// Live conditions from Open-Meteo (free non-commercial tier, CC BY 4.0), fetched by the phone itself.
// Uses plain fetch (not Angular's HttpClient) so the background alerts runner can reuse it (Task 31).
import { cellIdFor } from '../score/factors';
import type { Hour } from '../score/model';
import { db } from './db';

const FORECAST_URL =
  'https://api.open-meteo.com/v1/forecast?hourly=wind_speed_10m,wind_direction_10m,wind_gusts_10m,cloud_cover,pressure_msl,weather_code' +
  '&models=ecmwf_ifs025&forecast_days=7&timezone=GMT';
const MARINE_URL =
  'https://marine-api.open-meteo.com/v1/marine?hourly=wave_height,wave_period,wave_peak_period,swell_wave_peak_period,' +
  'sea_surface_temperature,ocean_current_velocity,sea_level_height_msl&forecast_days=7&timezone=GMT';

export type Conditions = { hours: Hour[]; fetchedAt: string; offline: boolean };

// Two requests per place. On any failure, the last copy for the same 0.1° cell with offline: true,
// or null when there is none — the screen then shows "Data unavailable", never numbers.
export async function fetchConditions(lat: number, lon: number): Promise<Conditions | null> {
  const key = cellIdFor(lat, lon);
  try {
    const where = `&latitude=${lat}&longitude=${lon}`;
    const [weather, sea] = await Promise.all([getJson(FORECAST_URL + where), getJson(MARINE_URL + where)]);
    const fresh = { key, hours: mergeHours(weather, sea), fetchedAt: new Date().toISOString() };
    await db.forecasts.put(fresh);
    return { hours: fresh.hours, fetchedAt: fresh.fetchedAt, offline: false };
  } catch {
    const cached = await db.forecasts.get(key);
    return cached ? { hours: cached.hours, fetchedAt: cached.fetchedAt, offline: true } : null;
  }
}

type Hourly = { hourly: Record<string, (number | string | null)[]> };

async function getJson(url: string): Promise<Hourly> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Open-Meteo ${response.status}`);
  return response.json();
}

// Joins the two responses hour by hour. Open-Meteo times are GMT without a zone: "2026-12-02T00:00".
function mergeHours(weather: Hourly, sea: Hourly): Hour[] {
  const w = weather.hourly;
  const s = sea.hourly;
  const seaIndex = new Map(s['time'].map((t, i) => [t, i]));
  const num = (v: number | string | null | undefined) => (typeof v === 'number' ? v : null);

  return w['time'].map((t, i) => {
    const j = seaIndex.get(t);
    const marine = (name: string) => (j === undefined ? null : num(s[name][j]));
    return {
      time: new Date(`${t}:00Z`).toISOString(),
      windKmh: w['wind_speed_10m'][i] as number,
      gustKmh: w['wind_gusts_10m'][i] as number,
      windFromDeg: w['wind_direction_10m'][i] as number,
      cloudPct: w['cloud_cover'][i] as number,
      pressureHpa: w['pressure_msl'][i] as number,
      weatherCode: w['weather_code'][i] as number,
      hsM: marine('wave_height'),
      periodS: marine('wave_period'),
      // wave_peak_period is empty for the whole forecast at some places (Kélibia, checked 2026-12-02)
      peakPeriodS: marine('wave_peak_period') ?? marine('swell_wave_peak_period'),
      sstC: marine('sea_surface_temperature'),
      currentKmh: marine('ocean_current_velocity'),
      seaLevelM: marine('sea_level_height_msl'),
    };
  });
}
