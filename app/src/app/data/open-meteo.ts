// Live conditions from Open-Meteo (free non-commercial tier, CC BY 4.0), fetched by the phone itself.
import { cellIdFor } from '../score/factors';
import type { Hour } from '../score/model';
import { db } from './db';
import { fetchHours } from './open-meteo-hours';

export type Conditions = { hours: Hour[]; fetchedAt: string; offline: boolean };

// Two requests per place. On any failure, the last copy for the same 0.1° cell with offline: true,
// or null when there is none — the screen then shows "Data unavailable", never numbers.
export async function fetchConditions(lat: number, lon: number): Promise<Conditions | null> {
  const key = cellIdFor(lat, lon);
  try {
    const fresh = { key, hours: await fetchHours(lat, lon), fetchedAt: new Date().toISOString() };
    await db.forecasts.put(fresh);
    return { hours: fresh.hours, fetchedAt: fresh.fetchedAt, offline: false };
  } catch {
    const cached = await db.forecasts.get(key);
    // A copy whose last hour has passed has nothing about now: unavailable, never old numbers.
    const current = cached && Date.parse(cached.hours[cached.hours.length - 1].time) >= Date.now();
    return current ? { hours: cached.hours, fetchedAt: cached.fetchedAt, offline: true } : null;
  }
}
