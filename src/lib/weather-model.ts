export interface WeatherPlace { name: string; latitude: number; longitude: number; }
export interface ForecastDay { at: number; code: number | null; high: number | null; low: number | null; chance: number | null; }
export interface Forecast {
  timezone: string;
  fetchedAt: number;
  current: { at: number; code: number | null; temperature: number | null; rainRate: number | null; };
  days: ForecastDay[];
}
export const WEATHER_TTL = 10 * 60 * 1000;
export const CURRENT_MAX_AGE = 30 * 60 * 1000;
export const bounded = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
const numeric = (value: unknown): number | null => typeof value === 'number' && Number.isFinite(value) ? value : null;

export function normalisePlace(place: WeatherPlace): WeatherPlace {
  if (!place.name || !Number.isFinite(place.latitude) || !Number.isFinite(place.longitude) || Math.abs(place.latitude) > 90 || Math.abs(place.longitude) > 180) throw new Error('Invalid location.');
  return { name: place.name.slice(0, 120), latitude: Math.round(place.latitude * 100) / 100, longitude: Math.round(place.longitude * 100) / 100 };
}

export function parseForecast(raw: any, fetchedAt = Date.now()): Forecast {
  if (!raw?.current || !raw?.daily || typeof raw.timezone !== 'string') throw new Error('Incomplete weather data.');
  new Intl.DateTimeFormat('en', { timeZone: raw.timezone });
  if (!Array.isArray(raw.daily.time) || raw.daily.time.length < 7 || numeric(raw.current.time) === null) throw new Error('Incomplete forecast dates.');
  const current = raw.current;
  const interval = numeric(current.interval);
  const rain = numeric(current.rain);
  const showers = numeric(current.showers);
  const rainRate = interval && interval > 0 && interval <= 3600 && rain !== null && showers !== null && raw.current_units?.rain === 'mm' && raw.current_units?.showers === 'mm'
    ? Math.max(0, rain + showers) * 3600 / interval : null;
  const days = raw.daily.time.slice(0, 7).map((time: unknown, index: number) => {
    if (numeric(time) === null) throw new Error('Invalid forecast date.');
    const chance = numeric(raw.daily.precipitation_probability_max?.[index]);
    return {
      at: (time as number) * 1000,
      code: numeric(raw.daily.weather_code?.[index]),
      high: numeric(raw.daily.temperature_2m_max?.[index]),
      low: numeric(raw.daily.temperature_2m_min?.[index]),
      chance: chance === null ? null : bounded(chance, 0, 100),
    };
  });
  return { timezone: raw.timezone, fetchedAt, current: { at: current.time * 1000, code: numeric(current.weather_code), temperature: numeric(current.temperature_2m), rainRate }, days };
}

export function currentIsFresh(forecast: Forecast, now = Date.now()) {
  return now - forecast.current.at <= CURRENT_MAX_AGE && forecast.current.at - now <= 15 * 60 * 1000;
}

export function condition(code: number | null): { label: string; icon: string; storm: boolean } {
  const labels: Record<number, string> = {
    0: 'Clear', 1: 'Mainly clear', 2: 'Partly cloudy', 3: 'Overcast', 45: 'Fog', 48: 'Freezing fog',
    51: 'Light drizzle', 53: 'Drizzle', 55: 'Dense drizzle', 56: 'Freezing drizzle', 57: 'Freezing drizzle',
    61: 'Light rain', 63: 'Rain', 65: 'Heavy rain', 66: 'Freezing rain', 67: 'Heavy freezing rain',
    71: 'Light snow', 73: 'Snow', 75: 'Heavy snow', 77: 'Snow grains', 80: 'Light showers', 81: 'Showers', 82: 'Heavy showers',
    85: 'Snow showers', 86: 'Heavy snow showers', 95: 'Thunderstorm', 96: 'Thunderstorm & hail', 99: 'Thunderstorm & hail',
  };
  const storm = code !== null && [95, 96, 99].includes(code);
  const icon = code === null || !(code in labels) ? 'unknown' : storm ? 'storm' : [71, 73, 75, 77, 85, 86].includes(code) ? 'snow' : code >= 51 ? 'rain' : code >= 45 ? 'fog' : code === 3 ? 'cloud' : code === 2 ? 'partly' : 'sun';
  return { label: code === null ? 'Unavailable' : labels[code] ?? 'Unavailable', icon, storm };
}

export function temperature(value: number | null, unit: 'c' | 'f') {
  return value === null ? '--' : `${Math.round(unit === 'f' ? value * 9 / 5 + 32 : value)}°`;
}

export function wetnessStep(wetness: number, rainRate: number, seconds: number, absorbency = 1): number {
  const dt = bounded(seconds, 0, 2);
  const rain = bounded(rainRate, 0, 40);
  if (rain > 0) return bounded(wetness + (1 - wetness) * rain * 0.00065 * dt * absorbency, 0, 0.85);
  return Math.max(0, wetness - (0.0003 + wetness * 0.0015) * dt);
}
