// Everything the app downloads, served from local fixtures, and a fixed clock, so each run sees the
// same forecast: Kélibia, Saturday 5 December 2026, 09:00 in Tunis (08:00 GMT).
import { readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';

export const NOW = new Date('2026-12-05T08:00:00Z');
const DATA = 'https://nmannaii.github.io/seabite/';
const fixture = (name: string) => JSON.parse(readFileSync(`src/app/data/fixtures/${name}`, 'utf8'));

// Like the real API, the served forecast starts today at 00:00 GMT (the fixture's times are moved to
// 5 December), one value per hour for 7 days: the index of a GMT time.
const START = Date.parse('2026-12-05T00:00:00Z');
export const hourAt = (iso: string) => (Date.parse(iso) - START) / 3600_000;
const moveToToday = (h: Hourly) => {
  h.hourly['time'] = h.hourly['time'].map((_, i) => new Date(START + i * 3600_000).toISOString().slice(0, 16));
};

// Flat percentiles: the same deciles for every month and species group.
const deciles = [0, 0.2, 0.4, 0.6, 0.8, 1, 1.2, 1.4, 1.6, 1.8, 2];
const covariates = ['temp', 'dawn', 'dusk', 'night', 'cloud', 'tide', 'cur', 'cur2', 'windOn', 'windOff', 'wind2', 'hs', 'hs2', 'moon', 'moonOverhead', 'pressure'];
const month = {
  means: Object.fromEntries(covariates.map((k) => [k, 0])),
  groups: Object.fromEntries(['any', 'predator', 'sparid', 'cephalopod'].map((g) => [g, { deciles, tempMean: 0 }])),
};
const cell = Object.fromEntries(Array.from({ length: 12 }, (_, m) => [String(m + 1), month]));

const fish = (id: string, group: string, season: number) => ({
  id, scientific: id, names: { en: `${id} (en)`, fr: `${id} (fr)`, ar: `${id} (ar)` }, group,
  temp: { min: 8, prefMin: 12, prefMax: 24, max: 30 }, season: Array(12).fill(season), minSizeCm: null, sizeRef: null, sources: ['e2e'],
});
export const spot = (id: string, lat: number, lon: number, extra = {}) => ({
  id, names: { en: `Spot ${id}`, fr: `Coin ${id}`, ar: `موقع ${id}` }, lat, lon, structure: 'pier', shoreNormalDeg: 90, depth50m: -6.5,
  governorate: 'nabeul', cellId: '36.85_11.15', staticScore: 0.7, restricted: false, source: 'osm', ...extra,
});

export const SPOTS = [
  spot('a', 36.86, 11.1),
  spot('b', 36.9, 11.12, { structure: 'rocks' }),
  spot('beach', 36.84, 11.09, { structure: 'beach' }),
  spot('mpa', 36.86, 11.11, { restricted: true }),
];

type Hourly = { hourly: Record<string, any[]> };
export type Options = {
  lang?: 'en' | 'fr' | 'ar';
  onboarded?: boolean;
  settings?: Record<string, unknown>; // saved settings (Capacitor Preferences)
  // Change the main forecast and the sea before they are served. Default: calm (gusts ≤ 40, waves ≤ 0.9 m).
  weather?: (forecast: Hourly, marine: Hourly) => void;
  // Ensemble: how many of 51 members gust 52 km/h at each hour index (null: the ensemble request fails).
  windyMembers?: ((i: number) => number) | null;
  openMeteo?: 'ok' | 'fail';
  percentiles?: boolean; // false: no star percentiles for this area
  spots?: unknown[];
};

export async function mockApp(page: Page, o: Options = {}) {
  await page.clock.setFixedTime(NOW);
  // Capacitor Preferences on the web: localStorage, prefix "CapacitorStorage.".
  const settings = { onboarded: o.onboarded ?? true, lang: o.lang ?? 'en', ...o.settings };
  await page.addInitScript((s) => {
    if (sessionStorage.getItem('e2e-seeded')) return; // only once, so the app's own changes survive reloads
    sessionStorage.setItem('e2e-seeded', '1');
    for (const [k, v] of Object.entries(s)) localStorage.setItem(`CapacitorStorage.${k}`, JSON.stringify(v));
  }, settings);

  const forecast: Hourly = fixture('forecast-kelibia.json');
  const marine: Hourly = fixture('marine-kelibia.json');
  marine.hourly['wave_height'] = marine.hourly['wave_height'].map((h: number) => Math.min(h, 0.9));
  marine.hourly['wave_peak_period'] = marine.hourly['wave_peak_period'].map((p: number) => Math.min(p, 8));
  marine.hourly['swell_wave_peak_period'] = marine.hourly['swell_wave_peak_period']?.map((p: number | null) => (p === null ? null : Math.min(p, 8)));
  forecast.hourly['wind_gusts_10m'] = forecast.hourly['wind_gusts_10m'].map((g: number) => Math.min(g, 40));
  forecast.hourly['wind_speed_10m'] = forecast.hourly['wind_speed_10m'].map((w: number) => Math.min(w, 25));
  forecast.hourly['weather_code'] = forecast.hourly['weather_code'].map((c: number) => (c >= 95 ? 3 : c));
  moveToToday(forecast);
  moveToToday(marine);
  o.weather?.(forecast, marine);

  // Nothing leaves the machine: unknown hosts fail, as offline.
  await page.route((url) => url.hostname !== 'localhost', (route) => route.abort());
  const meteo = (body: Hourly) => (route: any) => (o.openMeteo === 'fail' ? route.abort() : route.fulfill({ json: body }));
  await page.route('https://api.open-meteo.com/**', meteo(forecast));
  await page.route('https://marine-api.open-meteo.com/**', meteo(marine));
  await page.route('https://ensemble-api.open-meteo.com/**', (route) => {
    const windy = o.windyMembers === undefined ? () => 0 : o.windyMembers; // default: a calm ensemble
    if (!windy || o.openMeteo === 'fail') return route.fulfill({ status: 404 });
    const hourly: Record<string, any[]> = { time: forecast.hourly['time'] };
    for (let m = 0; m < 51; m++) {
      const suffix = m === 0 ? '' : `_member${String(m).padStart(2, '0')}`;
      hourly[`wind_gusts_10m${suffix}`] = forecast.hourly['time'].map((_, i) => (m < windy(i) ? 52 : 30));
    }
    return route.fulfill({ json: { hourly } });
  });

  const files: Record<string, unknown> = {
    species: [fish('bass', 'predator', 1), fish('bream', 'sparid', 0.8), fish('octopus', 'cephalopod', 0.1)],
    cells: [{ id: '36.85_11.15', lat: 36.85, lon: 11.15, gabes: false }],
    percentiles: { cells: o.percentiles === false ? {} : { '36.85_11.15': cell } },
    spots: o.spots ?? SPOTS,
  };
  await page.route(`${DATA}manifest.json`, (route) =>
    route.fulfill({ json: { files: Object.fromEntries(Object.keys(files).map((n) => [n, { version: 'e2e', sha256: '', url: `${n}.json` }])) } }),
  );
  for (const [name, data] of Object.entries(files)) {
    await page.route(`${DATA}${name}.json`, (route) => route.fulfill({ json: data }));
  }
}

// Sets every value of `key` from hour index `from` (inclusive) to `to` (exclusive).
export function setHours(h: Hourly, key: string, from: number, to: number, value: unknown) {
  for (let i = from; i < to && i < h.hourly[key].length; i++) h.hourly[key][i] = value;
}
