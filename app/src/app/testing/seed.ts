// Test helpers shared by the screen specs: static data in the local database and a stubbed Open-Meteo.
import { db } from '../data/db';
import type { Spot } from '../data/static-data';
import type { Group, Species } from '../score/model';
import forecast from '../data/fixtures/forecast-kelibia.json';
import marine from '../data/fixtures/marine-kelibia.json';

const deciles = [0, 0.2, 0.4, 0.6, 0.8, 1, 1.2, 1.4, 1.6, 1.8, 2];
const means = Object.fromEntries(
  ['temp', 'dawn', 'dusk', 'night', 'cloud', 'tide', 'cur', 'cur2', 'windOn', 'windOff', 'wind2', 'hs', 'hs2', 'moon', 'moonOverhead', 'pressure'].map((k) => [k, 0]),
);
const fish = (id: string, group: Group, season: number): Species => ({
  id, scientific: id, names: { en: `${id} (en)`, fr: id, ar: id }, group,
  temp: { min: 8, prefMin: 12, prefMax: 24, max: 30 }, season: Array(12).fill(season), minSizeCm: null, sizeRef: null, sources: ['t'],
});

export const SPECIES = [fish('bass', 'predator', 1), fish('bream', 'sparid', 0.8), fish('octopus', 'cephalopod', 0.2)];

export const spot = (id: string, lat: number, lon: number, extra: Partial<Spot> = {}): Spot => ({
  id, names: { en: `Spot ${id}`, fr: `Coin ${id}`, ar: id }, lat, lon, structure: 'pier', shoreNormalDeg: 90, depth50m: -6.5,
  governorate: 'nabeul', cellId: '36.85_11.15', staticScore: 0.7, restricted: false, source: 'osm', ...extra,
});

export async function seedStatic(spots: Spot[] = []) {
  const month = { means, groups: Object.fromEntries(['any', 'predator', 'sparid', 'cephalopod'].map((g) => [g, { deciles, tempMean: 0 }])) };
  const cell = Object.fromEntries(Array.from({ length: 12 }, (_, m) => [String(m + 1), month]));
  await db.staticFiles.clear();
  await db.forecasts.clear();
  await db.staticFiles.bulkPut([
    { name: 'species', version: 't', data: SPECIES },
    { name: 'cells', version: 't', data: [{ id: '36.85_11.15', lat: 36.85, lon: 11.15, gabes: false }, { id: '36.95_11.05', lat: 36.95, lon: 11.05, gabes: false }] },
    { name: 'percentiles', version: 't', data: { cells: { '36.85_11.15': cell, '36.95_11.05': cell } } },
    { name: 'spots', version: 't', data: spots },
  ]);
}

// Forecast and marine fixtures (Kélibia) for every point; everything else (manifest, ensemble) fails.
// waveM: every wave height set to this value instead of the calm (≤ 1 m) fixture.
export function stubOpenMeteo({ waveM }: { waveM?: number } = {}) {
  const calm = structuredClone(marine);
  calm.hourly.wave_height = calm.hourly.wave_height.map((h) => waveM ?? Math.min(h, 1));
  const weather = structuredClone(forecast);
  weather.hourly.wind_gusts_10m = weather.hourly.wind_gusts_10m.map((g) => Math.min(g, 40));
  vi.stubGlobal('fetch', async (url: string) =>
    url.includes('marine-api') ? new Response(JSON.stringify(calm))
      : url.includes('api.open-meteo.com') ? new Response(JSON.stringify(weather))
      : new Response('', { status: 404 }));
}
