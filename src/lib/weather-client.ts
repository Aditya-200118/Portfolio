import { getForecast, searchCities } from './weather-api';
import { condition, currentIsFresh, normalisePlace, parseForecast, temperature, WEATHER_TTL, CURRENT_MAX_AGE, type Forecast, type WeatherPlace } from './weather-model';
import { weatherIcon } from './weather-icons';
import { setPaperWeather } from './wet-paper';

const strip = document.querySelector<HTMLElement>('[data-weather-strip]')!;
const message = strip.querySelector<HTMLElement>('[data-weather-message]')!;
const panel = strip.querySelector<HTMLElement>('#weather-location-panel')!;
const toggle = strip.querySelector<HTMLButtonElement>('[data-location-toggle]')!;
const results = strip.querySelector<HTMLUListElement>('[data-city-results]')!;
const refresh = strip.querySelector<HTMLButtonElement>('[data-weather-refresh]')!;
const sessionKey = 'portfolio-weather-v1';
const displayChoice = document.querySelector<HTMLSelectElement>('select[data-forecast-display]');
if (displayChoice) {
  displayChoice.value = document.documentElement.dataset.forecastDisplay || 'paper';
  displayChoice.addEventListener('change', () => {
    const value = ['amber', 'phosphor'].includes(displayChoice.value) ? displayChoice.value : 'paper';
    document.documentElement.dataset.forecastDisplay = value;
    try { localStorage.setItem('portfolio-forecast-display', value); } catch { /* The display also works without storage. */ }
  });
}
let place: WeatherPlace | null = null;
let forecast: Forecast | null = null;
let unit: 'c' | 'f' = 'c';
let requestId = 0;
let requestController: AbortController | null = null;
let searchController: AbortController | null = null;
let searchId = 0;
let locationId = 0;
let lastAttempt = 0;
let loading = false;
let fallbackNotice = '';

const setText = (selector: string, text: string) => { document.querySelectorAll(selector).forEach(node => { node.textContent = text; }); };
const localClock = (date: Date, timezone?: string) => new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit', timeZoneName: 'short', ...(timezone ? { timeZone: timezone } : {}) }).format(date);

function clock() {
  const now = new Date();
  setText('[data-today-date]', now.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' }));
  const date = strip.querySelector<HTMLTimeElement>('[data-viewer-date]')!;
  const time = strip.querySelector<HTMLTimeElement>('[data-viewer-time]')!;
  date.textContent = new Intl.DateTimeFormat(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }).format(now);
  date.dateTime = now.toISOString();
  time.textContent = localClock(now);
  time.dateTime = now.toISOString();
  setText('[data-viewer-zone]', '· your time');
  if (!forecast) {
    strip.querySelectorAll<HTMLTimeElement>('[data-day-name]').forEach((node, index) => {
      const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + index, 12);
      node.textContent = day.toLocaleDateString(undefined, { weekday: 'short' });
    });
  }
}

function closeLocation(focus = false) {
  panel.hidden = true;
  toggle.setAttribute('aria-expanded', 'false');
  document.querySelector('[data-weather-today]')?.setAttribute('aria-expanded', 'false');
  strip.removeAttribute('data-location-open');
  if (focus) {
    const target = document.documentElement.dataset.page === 'inner' ? document.querySelector<HTMLButtonElement>('[data-weather-today]') : toggle;
    target?.focus({ preventScroll: true });
  }
}

function render() {
  setText('[data-weather-place]', place?.name ?? 'Your local forecast');
  setText('[data-today-place]', place?.name ?? 'Local weather');
  setText('[data-location-label]', place ? 'Change location' : 'Set location');
  refresh.hidden = !place;
  refresh.disabled = loading;
  if (!forecast) {
    setText('[data-today-temperature]', '--');
    setText('[data-today-condition]', 'Set location');
    document.querySelector('[data-today-icon]')?.replaceChildren();
    setText('[data-current-temperature]', '--');
    setText('[data-current-condition]', 'Not set');
    setText('[data-current-rain]', '');
    setText('[data-weather-updated]', 'Waiting for location');
    strip.querySelector('[data-current-icon]')?.replaceChildren();
    strip.querySelectorAll('[data-forecast-day]').forEach((node) => {
      (node as HTMLElement).style.removeProperty('--precip');
      node.querySelector('[data-day-icon]')?.replaceChildren();
      for (const key of ['high', 'low', 'condition']) { const text = node.querySelector(`[data-day-${key}]`); if (text) text.textContent = '--'; }
      const chance = node.querySelector('[data-day-chance]'); if (chance) chance.textContent = '--% precip.';
    });
    setPaperWeather({ rate: 0, storm: false, expiresAt: 0 });
    clock();
    return;
  }
  const { current } = forecast;
  const weather = condition(current.code);
  const fresh = currentIsFresh(forecast);
  setText('[data-today-temperature]', temperature(current.temperature, unit));
  setText('[data-today-condition]', `${weather.label}${fresh ? '' : ' (saved)'}`);
  document.querySelector('[data-today-icon]')?.replaceChildren(weatherIcon(weather.icon));
  strip.querySelector('[data-current-icon]')?.replaceChildren(weatherIcon(weather.icon));
  setText('[data-current-temperature]', temperature(current.temperature, unit));
  setText('[data-current-condition]', `${weather.label}${fresh ? '' : ' (saved)'}`);
  setText('[data-current-rain]', current.rainRate === null ? 'Rain estimate unavailable' : `${current.rainRate.toFixed(1)} mm/h rain est.`);
  strip.querySelectorAll<HTMLElement>('[data-forecast-day]').forEach((node, index) => {
    const day = forecast!.days[index];
    const summary = condition(day.code);
    const date = new Date(day.at);
    const time = node.querySelector<HTMLTimeElement>('[data-day-name]')!;
    time.dateTime = date.toISOString();
    time.textContent = new Intl.DateTimeFormat(undefined, { weekday: 'short', timeZone: forecast!.timezone }).format(date);
    time.title = new Intl.DateTimeFormat(undefined, { dateStyle: 'full', timeZone: forecast!.timezone }).format(date);
    node.querySelector('[data-day-icon]')?.replaceChildren(weatherIcon(summary.icon));
    node.querySelector('[data-day-condition]')!.textContent = summary.label;
    node.querySelector('[data-day-high]')!.textContent = temperature(day.high, unit);
    node.querySelector('[data-day-low]')!.textContent = temperature(day.low, unit);
    const chance = node.querySelector('[data-day-chance]')!;
    chance.textContent = day.chance === null ? '--% precip.' : `${Math.round(day.chance)}% precip.`;
    node.style.setProperty('--precip', `${day.chance ?? 0}%`);
    chance.setAttribute('aria-label', day.chance === null ? 'Precipitation probability unavailable' : `${Math.round(day.chance)} percent maximum probability of precipitation`);
  });
  setText('[data-weather-updated]', `Model data · ${localClock(new Date(current.at), forecast.timezone)}`);
  if (!loading && !fresh && !fallbackNotice) message.textContent = 'Saved forecast; current conditions are out of date. Paper rain is paused.';
  setPaperWeather({ rate: fresh ? current.rainRate ?? 0 : 0, storm: fresh && weather.storm, expiresAt: current.at + CURRENT_MAX_AGE });
}

async function loadForecast(next: WeatherPlace, force = false) {
  const samePlace = place?.latitude === next.latitude && place?.longitude === next.longitude;
  if (!force && samePlace && forecast && Date.now() - forecast.fetchedAt < WEATHER_TTL) { closeLocation(true); render(); return; }
  const id = ++requestId;
  requestController?.abort();
  requestController = new AbortController();
  const controller = requestController;
  const timeout = setTimeout(() => controller.abort(), 12000);
  if (!samePlace) {
    forecast = null;
    setPaperWeather({ rate: 0, storm: false, expiresAt: 0 });
    try { sessionStorage.removeItem(sessionKey); } catch { /* Do not restore a previous city after a failed change. */ }
  }
  place = normalisePlace(next);
  lastAttempt = Date.now();
  loading = true;
  fallbackNotice = '';
  message.textContent = 'Loading forecast...';
  strip.setAttribute('aria-busy', 'true');
  render();
  try {
    const response = await getForecast(place, controller.signal);
    if (id !== requestId) return;
    forecast = response.forecast;
    try { sessionStorage.setItem(sessionKey, JSON.stringify({ place, raw: response.raw, fetchedAt: forecast.fetchedAt })); } catch { /* Optional tab-session cache. */ }
    message.textContent = '';
    closeLocation(panel.contains(document.activeElement));
    results.replaceChildren();
  } catch (error) {
    if (id !== requestId) return;
    fallbackNotice = error instanceof Error && error.name !== 'AbortError' ? error.message : 'Weather request timed out. Please try again.';
    message.textContent = `${fallbackNotice}${forecast ? ' Showing the saved forecast.' : ''}`;
  } finally {
    clearTimeout(timeout);
    if (id === requestId) {
      loading = false;
      strip.removeAttribute('aria-busy');
      render();
    }
  }
}

toggle.addEventListener('click', () => {
  panel.hidden = !panel.hidden;
  toggle.setAttribute('aria-expanded', String(!panel.hidden));
  strip.toggleAttribute('data-location-open', !panel.hidden);
});
document.querySelector<HTMLButtonElement>('[data-weather-today]')?.addEventListener('click', event => {
  panel.hidden = !panel.hidden;
  strip.toggleAttribute('data-location-open', !panel.hidden);
  toggle.setAttribute('aria-expanded', String(!panel.hidden));
  (event.currentTarget as HTMLElement).setAttribute('aria-expanded', String(!panel.hidden));
  if (!panel.hidden) strip.querySelector<HTMLInputElement>('#weather-city')?.focus({ preventScroll: true });
});
document.addEventListener('astro:before-preparation', () => closeLocation());
strip.addEventListener('keydown', (event) => { if (event.key === 'Escape' && !panel.hidden) { closeLocation(true); event.preventDefault(); } });

strip.querySelector('[data-city-form]')?.addEventListener('submit', async (event) => {
  event.preventDefault();
  const query = strip.querySelector<HTMLInputElement>('#weather-city')!.value.trim();
  if (query.length < 2) return;
  const id = ++searchId;
  locationId++;
  searchController?.abort();
  searchController = new AbortController();
  const controller = searchController;
  const timeout = setTimeout(() => controller.abort(), 10000);
  results.replaceChildren();
  message.textContent = 'Searching locations...';
  try {
    const places = await searchCities(query, controller.signal);
    if (id !== searchId) return;
    for (const option of places) {
      const row = document.createElement('li');
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = option.name;
      button.addEventListener('click', () => { locationId++; void loadForecast(option); });
      row.append(button); results.append(row);
    }
    message.textContent = places.length ? 'Choose a matching location.' : 'No matching locations. Try a nearby city or add the country.';
  } catch { if (id === searchId) message.textContent = 'Location search is unavailable. Try again or use your device location.'; }
  finally { clearTimeout(timeout); }
});

strip.querySelector('[data-geolocate]')?.addEventListener('click', () => {
  if (!navigator.geolocation) { message.textContent = 'This browser cannot share location. Search for a city instead.'; return; }
  const id = ++locationId;
  searchId++;
  searchController?.abort();
  results.replaceChildren();
  message.textContent = 'Waiting for location permission...';
  navigator.geolocation.getCurrentPosition((position) => {
    if (id !== locationId) return;
    const lat = Math.round(position.coords.latitude * 100) / 100;
    const lon = Math.round(position.coords.longitude * 100) / 100;
    const name = `Near you · ${Math.abs(lat).toFixed(2)}°${lat >= 0 ? 'N' : 'S'}, ${Math.abs(lon).toFixed(2)}°${lon >= 0 ? 'E' : 'W'}`;
    void loadForecast({ name, latitude: lat, longitude: lon });
  }, (error) => {
    if (id !== locationId) return;
    message.textContent = error.code === 1 ? 'Location permission was not granted. You can search for a city instead.' : 'Could not get your location. Search for a city instead.';
  }, { enableHighAccuracy: false, timeout: 12000, maximumAge: 10 * 60 * 1000 });
});

strip.querySelector('[data-clear-location]')?.addEventListener('click', () => {
  requestId++; searchId++; locationId++;
  requestController?.abort(); searchController?.abort();
  forecast = null; place = null; loading = false; fallbackNotice = '';
  strip.removeAttribute('aria-busy');
  results.replaceChildren();
  strip.querySelector<HTMLInputElement>('#weather-city')!.value = '';
  try { sessionStorage.removeItem(sessionKey); } catch { /* In-memory state has been cleared. */ }
  message.textContent = 'Location cleared. Choose a location to see the forecast.';
  render();
});
strip.querySelector('[data-weather-unit]')?.addEventListener('click', (event) => {
  unit = unit === 'c' ? 'f' : 'c';
  const button = event.currentTarget as HTMLButtonElement;
  button.textContent = unit === 'c' ? '°C / °F' : '°F / °C';
  button.setAttribute('aria-label', unit === 'c' ? 'Switch to Fahrenheit' : 'Switch to Celsius');
  render();
});
refresh.addEventListener('click', () => {
  if (!place || loading) return;
  if (Date.now() - lastAttempt < 60000) { message.textContent = 'Please wait a minute between refreshes.'; return; }
  void loadForecast(place, true);
});

try {
  const saved = JSON.parse(sessionStorage.getItem(sessionKey) ?? 'null');
  if (saved && typeof saved.fetchedAt === 'number' && saved.fetchedAt <= Date.now()) {
    place = normalisePlace(saved.place);
    if (Date.now() - saved.fetchedAt < 6 * 60 * 60 * 1000) forecast = parseForecast(saved.raw, saved.fetchedAt);
  }
} catch { place = null; forecast = null; }
clock(); render();
if (place) {
  if (forecast && Date.now() - forecast.fetchedAt < WEATHER_TTL) message.textContent = currentIsFresh(forecast) ? '' : 'Saved forecast; current conditions are out of date. Paper rain is paused.';
  else void loadForecast(place, true);
}

function refreshIfDue() {
  if (document.hidden) return;
  clock();
  if (place && !loading && Date.now() - lastAttempt >= 15 * 60 * 1000 && (!forecast || Date.now() - forecast.fetchedAt >= WEATHER_TTL)) void loadForecast(place, true);
  else if (forecast && !currentIsFresh(forecast)) render();
}
setInterval(refreshIfDue, 60000);
document.addEventListener('visibilitychange', refreshIfDue);
document.addEventListener('astro:page-load', clock);
