// The ECMWF ensemble (51 forecasts) from Open-Meteo, for the danger count "N of M forecasts"
// and the confidence of the stars (design §5.4). The ensemble has wind, gusts, cloud and pressure;
// each member is paired with the deterministic sea values and weather code of `base`.
import type { Hour } from '../score/model';

const ENSEMBLE_URL =
  'https://ensemble-api.open-meteo.com/v1/ensemble?hourly=wind_speed_10m,wind_direction_10m,wind_gusts_10m,cloud_cover,pressure_msl' +
  '&models=ecmwf_ifs025&forecast_days=7&timezone=GMT';

export async function fetchEnsemble(lat: number, lon: number, base: Hour[]): Promise<Hour[][] | null> {
  try {
    const response = await fetch(`${ENSEMBLE_URL}&latitude=${lat}&longitude=${lon}`);
    if (!response.ok) return null;
    const hourly: Record<string, (number | string | null)[]> = (await response.json()).hourly;
    const row = new Map(hourly['time'].map((t, i) => [new Date(`${t}:00Z`).toISOString(), i]));

    // member 0 is the control run ("wind_speed_10m"), then "wind_speed_10m_member01" …
    const suffixes = Object.keys(hourly)
      .filter((k) => k.startsWith('wind_gusts_10m'))
      .map((k) => k.slice('wind_gusts_10m'.length));

    return suffixes.map((suffix) =>
      base.map((h) => {
        const i = row.get(h.time);
        const value = (name: string, fallback: number) => {
          const v = i === undefined ? null : hourly[name + suffix]?.[i];
          return typeof v === 'number' ? v : fallback;
        };
        return {
          ...h,
          windKmh: value('wind_speed_10m', h.windKmh),
          windFromDeg: value('wind_direction_10m', h.windFromDeg),
          gustKmh: value('wind_gusts_10m', h.gustKmh),
          cloudPct: value('cloud_cover', h.cloudPct),
          pressureHpa: value('pressure_msl', h.pressureHpa),
        };
      }),
    );
  } catch {
    return null;
  }
}
