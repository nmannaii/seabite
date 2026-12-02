// Saved spots with a condition alert (plan Task 31). A saved spot is an alert rule: the spot plus the
// stars wanted and the weekdays. The background runner cannot read IndexedDB, so every change is copied
// to it (syncAlertsToRunner); the runner keeps lastFiredAt itself.
import { BackgroundRunner } from '@capacitor/background-runner';
import type { Species } from '../score/model';
import { db } from './db';
import { getSetting } from './settings';
import { type PercentilesFile, type Spot, loadStatic } from './static-data';

export type SavedSpot = { id: string; spotId: string; minStars: number; days: number[] | null };

export const RUNNER_LABEL = 'org.seabite.alerts';

export function listAlerts(): Promise<SavedSpot[]> {
  return db.alerts.toArray();
}

export async function alertFor(spotId: string): Promise<SavedSpot | null> {
  return (await db.alerts.where({ spotId }).first()) ?? null;
}

export async function saveAlert(rule: Omit<SavedSpot, 'id'>): Promise<void> {
  const existing = await alertFor(rule.spotId);
  await db.alerts.put({ ...rule, id: existing?.id ?? crypto.randomUUID() });
  await syncAlertsToRunner();
}

export async function deleteAlert(spotId: string): Promise<void> {
  await db.alerts.where({ spotId }).delete();
  await syncAlertsToRunner();
}

// Everything the runner needs to rate a spot: the rules with their spot, the species and the
// percentiles of the spots' cells only (the whole file is too big for its key-value store).
export async function syncAlertsToRunner(): Promise<void> {
  const [lang, rules, spots, species, percentiles] = await Promise.all([
    getSetting('lang', 'en'),
    listAlerts(),
    loadStatic<Spot[]>('spots'),
    loadStatic<Species[]>('species'),
    loadStatic<PercentilesFile>('percentiles'),
  ]);
  const withSpot = rules.flatMap((r) => {
    const spot = spots?.find((s) => s.id === r.spotId);
    return spot ? [{ ...r, spot: { lat: spot.lat, lon: spot.lon, structure: spot.structure, shoreNormalDeg: spot.shoreNormalDeg, cellId: spot.cellId, names: spot.names } }] : [];
  });
  const cells = Object.fromEntries(withSpot.map((r) => [r.spot.cellId, percentiles?.cells[r.spot.cellId]]).filter(([, c]) => c));
  const payload = JSON.stringify({ lang, rules: withSpot, species: species ?? [], percentiles: cells });
  try {
    await BackgroundRunner.dispatchEvent({ label: RUNNER_LABEL, event: 'syncAlerts', details: { payload } });
  } catch {
    // PWA: no background runner (alerts are Android-only)
  }
}
