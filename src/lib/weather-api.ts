import { normalisePlace, parseForecast, type WeatherPlace } from './weather-model';

export function forecastURL(place: WeatherPlace) {
  const rounded = normalisePlace(place);
  const url = new URL('https://api.open-meteo.com/v1/forecast');
  url.search = new URLSearchParams({
    latitude: String(rounded.latitude), longitude: String(rounded.longitude),
    current: 'temperature_2m,rain,showers,weather_code',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max',
    timezone: 'auto', timeformat: 'unixtime', temperature_unit: 'celsius', precipitation_unit: 'mm', forecast_days: '7',
  }).toString();
  return url;
}

async function request(url: URL, signal: AbortSignal): Promise<any> {
  const response = await fetch(url, { signal, credentials: 'omit', referrerPolicy: 'no-referrer' });
  if (!response.ok) throw new Error(response.status === 429 ? 'Weather service is busy. Please try again later.' : 'Weather service is unavailable. Please try again.');
  return response.json();
}

export async function getForecast(place: WeatherPlace, signal: AbortSignal) {
  const raw = await request(forecastURL(place), signal);
  return { raw, forecast: parseForecast(raw) };
}

export async function searchCities(query: string, signal: AbortSignal): Promise<WeatherPlace[]> {
  const url = new URL('https://geocoding-api.open-meteo.com/v1/search');
  url.search = new URLSearchParams({ name: query.trim().slice(0, 80), count: '5', language: 'en', format: 'json' }).toString();
  const raw = await request(url, signal);
  if (!Array.isArray(raw.results)) return [];
  return raw.results.slice(0, 5).flatMap((item: any) => {
    try { return [normalisePlace({ name: [item.name, item.admin1, item.country].filter(Boolean).join(', '), latitude: item.latitude, longitude: item.longitude })]; }
    catch { return []; }
  });
}
