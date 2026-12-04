// Everything the app downloads, served from local fixtures, and a fixed clock, so each run sees the
// same forecast: Kélibia, Saturday 5 December 2026, 09:00 in Tunis.
import { readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';

export const NOW = new Date('2026-12-05T08:00:00Z');
const DATA = 'https://nmannaii.github.io/seabite/';
const fixture = (name: string) => JSON.parse(readFileSync(`src/app/data/fixtures/${name}`, 'utf8'));

// Flat percentiles: the same deciles for every month and species group.
const deciles = [0, 0.2, 0.4, 0.6, 0.8, 1, 1.2, 1.4, 1.6, 1.8, 2];
const covariates = ['temp', 'dawn', 'dusk', 'night', 'cloud', 'tide', 'cur', 'cur2', 'windOn', 'windOff', 'wind2', 'hs', 'hs2', 'moon', 'moonOverhead', 'pressure'];
const month = {
  means: Object.fromEntries(covariates.map((k) => [k, 0])),
  groups: Object.fromEntries(['any', 'predator', 'sparid', 'cephalopod'].map((g) => [g, { deciles, tempMean: 0 }])),
};
const cell = Object.fromEntries(Array.from({ length: 12 }, (_, m) => [String(m + 1), month]));

const fish = (id: string, group: string) => ({
  id, scientific: id, names: { en: `${id} (en)`, fr: `${id} (fr)`, ar: `${id} (ar)` }, group,
  temp: { min: 8, prefMin: 12, prefMax: 24, max: 30 }, season: Array(12).fill(1), minSizeCm: null, sizeRef: null, sources: ['e2e'],
});
const spot = (id: string, lat: number, lon: number, extra = {}) => ({
  id, names: { en: `Spot ${id}`, fr: `Coin ${id}`, ar: `موقع ${id}` }, lat, lon, structure: 'pier', shoreNormalDeg: 90, depth50m: -6.5,
  governorate: 'nabeul', cellId: '36.85_11.15', staticScore: 0.7, restricted: false, source: 'osm', ...extra,
});

const files: Record<string, unknown> = {
  species: [fish('bass', 'predator'), fish('bream', 'sparid')],
  cells: [{ id: '36.85_11.15', lat: 36.85, lon: 11.15, gabes: false }],
  percentiles: { cells: { '36.85_11.15': cell } },
  spots: [spot('a', 36.86, 11.1), spot('b', 36.9, 11.12, { structure: 'rocks' }), spot('mpa', 36.86, 11.11, { restricted: true })],
};

// weather: 'calm' keeps gusts under 40 km/h and waves under 1 m; 'storm' sets gusts to 52 km/h everywhere.
export async function mockApp(page: Page, { lang = 'en', weather = 'calm' }: { lang?: 'en' | 'fr' | 'ar'; weather?: 'calm' | 'storm' } = {}) {
  await page.clock.setFixedTime(NOW);
  // Capacitor Preferences on the web: localStorage with this prefix. Skip onboarding, pick the language.
  await page.addInitScript((l) => {
    localStorage.setItem('CapacitorStorage.onboarded', 'true');
    localStorage.setItem('CapacitorStorage.lang', JSON.stringify(l));
  }, lang);

  const forecast = fixture('forecast-kelibia.json');
  const marine = fixture('marine-kelibia.json');
  marine.hourly.wave_height = marine.hourly.wave_height.map((h: number) => Math.min(h, 0.9));
  forecast.hourly.wind_gusts_10m = forecast.hourly.wind_gusts_10m.map((g: number) => (weather === 'storm' ? 52 : Math.min(g, 40)));

  // Nothing leaves the machine: unknown hosts fail, as offline.
  await page.route((url) => url.hostname !== 'localhost', (route) => route.abort());
  await page.route('https://api.open-meteo.com/**', (route) => route.fulfill({ json: forecast }));
  await page.route('https://marine-api.open-meteo.com/**', (route) => route.fulfill({ json: marine }));
  await page.route('https://ensemble-api.open-meteo.com/**', (route) => route.fulfill({ status: 404 })); // main forecast only
  await page.route(`${DATA}manifest.json`, (route) =>
    route.fulfill({ json: { files: Object.fromEntries(Object.keys(files).map((n) => [n, { version: 'e2e', sha256: '', url: `${n}.json` }])) } }),
  );
  for (const [name, data] of Object.entries(files)) {
    await page.route(`${DATA}${name}.json`, (route) => route.fulfill({ json: data }));
  }
}
