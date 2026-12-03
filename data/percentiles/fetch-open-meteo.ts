// Downloads the 2016–2025 hourly hindcast of every cell from Open-Meteo, then joins it with the CMEMS
// sea values (fetch_cmems.py) into .cache/hindcast/<cellId>.json for build-percentiles.ts (plan Task 15).
//   node percentiles/fetch-open-meteo.ts
// Resumable: what is already in .cache/ is not downloaded again. Stops before DAILY_BUDGET weighted calls
// and carries on at the next scheduled run (the full download is about 170,000 weighted calls: ~3 weeks).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import type { Hour } from '../../app/src/app/score/model.ts';

const YEARS = [2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025];
const DAILY_BUDGET = 8000; // free tier: < 10,000 calls a day (design §3)
const WEATHER_VARS = ['wind_speed_10m', 'wind_direction_10m', 'wind_gusts_10m', 'cloud_cover', 'pressure_msl', 'weather_code'];
const WAVE_VARS = ['wave_height', 'wave_period', 'wave_peak_period'];

// open-meteo.com/en/pricing: a call with more than 10 variables or more than 2 weeks of data
// counts as several calls, in proportion.
export function callWeight(variables: number, days: number): number {
  return Math.max(1, variables / 10) * Math.max(1, days / 14);
}

type Hourly = { hourly: Record<string, (number | string | null)[]> };
type SeaValues = { sstC: number | null; seaLevelM: number | null; currentKmh: number | null };

// One Hour per weather hour; waves and sea values joined by time, null where missing (never 0).
// An hour with missing weather is dropped rather than filled with a made-up value.
export function toHours(weather: Hourly, waves: Hourly, sea: Map<string, SeaValues>): Hour[] {
  const w = weather.hourly;
  const waveIndex = new Map(waves.hourly['time'].map((t, i) => [t, i]));
  const num = (v: unknown) => (typeof v === 'number' ? v : null);
  const hours = w['time'].map((t, i): Hour | null => {
    const weatherValues = WEATHER_VARS.map((name) => num(w[name][i]));
    if (weatherValues.some((v) => v === null)) return null;
    const [windKmh, windFromDeg, gustKmh, cloudPct, pressureHpa, weatherCode] = weatherValues as number[];
    const j = waveIndex.get(t as string);
    const wave = (name: string) => (j === undefined ? null : num(waves.hourly[name][j]));
    const time = new Date(`${t}:00Z`).toISOString();
    const s = sea.get(time);
    return {
      time,
      windKmh, gustKmh, windFromDeg, cloudPct, pressureHpa, weatherCode,
      hsM: wave('wave_height'),
      periodS: wave('wave_period'),
      peakPeriodS: wave('wave_peak_period'),
      sstC: s?.sstC ?? null,
      currentKmh: s?.currentKmh ?? null,
      seaLevelM: s?.seaLevelM ?? null,
    };
  });
  return hours.filter((h): h is Hour => h !== null);
}

const CACHE = new URL('../.cache/', import.meta.url);
let spent = 0;

// Open-Meteo is sometimes busy (connect timeout, 429, 5xx): wait and try again, 4 tries in about 2 minutes.
// Returns null when it is still unreachable, so the run can stop and keep what it has.
async function fetchWithRetry(url: string): Promise<Response | null> {
  for (const waitS of [0, 10, 30, 90]) {
    await new Promise((resolve) => setTimeout(resolve, waitS * 1000));
    try {
      const response = await fetch(url);
      if (response.status !== 429 && response.status < 500) return response;
      console.warn(`${response.status} from Open-Meteo, retrying`);
    } catch (e) {
      console.warn(`${(e as Error).message} from Open-Meteo, retrying`);
    }
  }
  return null;
}

// Fetches once and keeps the answer in .cache/open-meteo/. Throws "budget" when today's budget is used,
// or when Open-Meteo stays unreachable: either way the next scheduled run carries on from the cache.
async function cached(file: string, url: string, weight: number): Promise<Hourly> {
  const path = new URL(`open-meteo/${file}`, CACHE);
  if (existsSync(path)) return JSON.parse(readFileSync(path, 'utf8'));
  if (spent + weight > DAILY_BUDGET) throw new Error('budget');
  const response = await fetchWithRetry(url);
  if (!response) throw new Error('budget');
  if (!response.ok) throw new Error(`${response.status} ${url}`);
  spent += weight;
  const text = await response.text();
  mkdirSync(new URL('.', path), { recursive: true });
  writeFileSync(path, text);
  return JSON.parse(text);
}

// .cache/cmems/<cellId>.csv from fetch_cmems.py: time,sstC,seaLevelM,currentKmh (bias-corrected)
function readSea(cellId: string): Map<string, SeaValues> {
  const path = new URL(`cmems/${cellId}.csv`, CACHE);
  const sea = new Map<string, SeaValues>();
  if (!existsSync(path)) return sea;
  const num = (v: string) => (v === '' ? null : Number(v));
  for (const line of readFileSync(path, 'utf8').trim().split('\n').slice(1)) {
    const [time, sst, level, current] = line.split(',');
    sea.set(new Date(time).toISOString(), { sstC: num(sst), seaLevelM: num(level), currentKmh: num(current) });
  }
  return sea;
}

if (import.meta.main) {
  const cells: { id: string; lat: number; lon: number }[] = JSON.parse(readFileSync(new URL('../../site/cells.json', import.meta.url), 'utf8'));
  mkdirSync(new URL('hindcast/', CACHE), { recursive: true });
  try {
    for (const cell of cells) {
      const hours: Hour[] = [];
      for (const year of YEARS) {
        const where = `latitude=${cell.lat}&longitude=${cell.lon}&start_date=${year}-01-01&end_date=${year}-12-31&timezone=GMT`;
        const days = year % 4 === 0 ? 366 : 365;
        const weather = await cached(`${cell.id}/${year}-weather.json`,
          `https://archive-api.open-meteo.com/v1/archive?${where}&hourly=${WEATHER_VARS.join(',')}`, callWeight(WEATHER_VARS.length, days));
        const waves = await cached(`${cell.id}/${year}-waves.json`,
          `https://marine-api.open-meteo.com/v1/marine?${where}&models=era5_ocean&hourly=${WAVE_VARS.join(',')}`, callWeight(WAVE_VARS.length, days));
        hours.push(...toHours(weather, waves, readSea(cell.id)));
      }
      writeFileSync(new URL(`hindcast/${cell.id}.json`, CACHE), JSON.stringify(hours));
      console.log(`${cell.id}: ${hours.length} hours (${Math.round(spent)} weighted calls so far)`);
    }
  } catch (e) {
    if ((e as Error).message !== 'budget') throw e;
    console.log(`Stopped: daily budget reached or Open-Meteo unreachable (${Math.round(spent)} weighted calls); the next run continues.`);
  }
}
