import assert from 'node:assert/strict';
import { parseForecast, currentIsFresh, wetnessStep, normalisePlace, condition, temperature } from '../src/lib/weather-model.ts';

const now = Date.now();
const raw = {
  timezone: 'America/New_York', current_units: { rain: 'mm', showers: 'mm' },
  current: { time: now / 1000, interval: 900, rain: 0.4, showers: 0.2, temperature_2m: 20, weather_code: 95 },
  daily: { time: Array.from({ length: 7 }, (_, i) => now / 1000 + i * 86400), precipitation_probability_max: [80, 25, null, 0, 100, 70, 20] },
};
const parsed = parseForecast(raw, now);
assert(Math.abs(parsed.current.rainRate - 2.4) < 1e-8);
assert.equal(parsed.days[2].chance, null);
assert(currentIsFresh(parsed, now));
assert(!currentIsFresh(parsed, now + 31 * 60000));
assert(condition(95).storm);
assert(!condition(3).storm);
assert.equal(temperature(0, 'f'), '32°');
assert.equal(temperature(null, 'c'), '--');
assert.equal(parseForecast({ ...raw, current: { ...raw.current, rain: null } }).current.rainRate, null);
assert.equal(parseForecast({ ...raw, current: { ...raw.current, rain: 0, showers: 0 } }).current.rainRate, 0);
assert.equal(normalisePlace({ name: 'City', latitude: 28.981135, longitude: 79.401174 }).latitude, 28.98);
assert.throws(() => normalisePlace({ name: 'Invalid', latitude: 200, longitude: 1 }));
assert.throws(() => parseForecast({ ...raw, daily: {} }));
let drizzle = 0, rain = 0, storm = 0;
for (let i = 0; i < 180; i++) {
  drizzle = wetnessStep(drizzle, 0.7, 1);
  rain = wetnessStep(rain, 5, 1);
  storm = wetnessStep(storm, 16, 1);
}
assert(drizzle < rain && rain < storm && storm <= 0.85);
assert(wetnessStep(rain, 0, 1) < rain);
assert.equal(wetnessStep(0, 0, 1), 0);
assert.equal(wetnessStep(0, 5, 1000), wetnessStep(0, 5, 2));
console.log('Weather checks passed:', { drizzleAfter3Minutes: drizzle, rainAfter3Minutes: rain, stormAfter3Minutes: storm });
