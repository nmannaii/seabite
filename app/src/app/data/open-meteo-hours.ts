// The two Open-Meteo requests for one place, joined hour by hour. Plain fetch and no IndexedDB, so the
// background alerts runner (Task 31, src/runners/alerts-runner.ts) uses the same code as the app.
import type { Hour } from '../score/model';

const FORECAST_URL =
  'https://api.open-meteo.com/v1/forecast?hourly=wind_speed_10m,wind_direction_10m,wind_gusts_10m,cloud_cover,pressure_msl,weather_code' +
  '&models=ecmwf_ifs025&forecast_days=7&timezone=GMT';
const MARINE_URL =
  'https://marine-api.open-meteo.com/v1/marine?hourly=wave_height,wave_period,wave_peak_period,swell_wave_peak_period,' +
  'sea_surface_temperature,ocean_current_velocity,sea_level_height_msl&forecast_days=7&timezone=GMT';

export async function fetchHours(lat: number, lon: number): Promise<Hour[]> {
  const where = `&latitude=${lat}&longitude=${lon}`;
  const [weather, sea] = await Promise.all([getJson(FORECAST_URL + where), getJson(MARINE_URL + where)]);
  return mergeHours(weather, sea);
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
