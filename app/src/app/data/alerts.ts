// Saved spots with a condition alert (plan Task 31): one row per spot, with the stars wanted.
// The background runner cannot read IndexedDB, so every change is copied to it (syncAlertsToRunner);
// the runner remembers itself when each spot last notified.
import { BackgroundRunner } from '@capacitor/background-runner';
import { Capacitor } from '@capacitor/core';
import type { Species } from '../score/model';
import type { Lang } from '../i18n';
import { db } from './db';
import { getSetting } from './settings';
import { type PercentilesFile, type Spot, loadStatic } from './static-data';

export type SavedSpot = { spotId: string; minStars: number };

export const RUNNER_LABEL = 'org.seabite.alerts';

export function listAlerts(): Promise<SavedSpot[]> {
  return db.alerts.toArray();
}

export async function alertFor(spotId: string): Promise<SavedSpot | null> {
  return (await db.alerts.get(spotId)) ?? null;
}

export async function saveAlert(saved: SavedSpot): Promise<void> {
  await db.alerts.put(saved);
  await syncAlertsToRunner();
}

export async function deleteAlert(spotId: string): Promise<void> {
  await db.alerts.delete(spotId);
  await syncAlertsToRunner();
}

// Everything the runner needs to rate a spot: each rule with its place, cell and name in the
// owner's language, the species and the percentiles of those cells only (the whole file is too big
// for the runner's key-value store). Android only: the PWA has no background runner.
export async function syncAlertsToRunner(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  const rules = await listAlerts();
  const [lang, spots, species, percentiles] = await Promise.all([
    getSetting<Lang>('lang', 'en'),
    // no saved spot: no need to read the big static files
    rules.length ? loadStatic<Spot[]>('spots') : null,
    rules.length ? loadStatic<Species[]>('species') : null,
    rules.length ? loadStatic<PercentilesFile>('percentiles') : null,
  ]);
  const synced = rules.flatMap((r) => {
    const spot = spots?.find((s) => s.id === r.spotId);
    if (!spot || spot.restricted) return []; // a spot now in a protected area is never rated
    // gabes only changes the "why" priors, which a notification does not show
    const place = { lat: spot.lat, lon: spot.lon, structure: spot.structure, shoreNormalDeg: spot.shoreNormalDeg, gabes: false };
    return [{ ...r, place, cellId: spot.cellId, name: spot.names[lang] }];
  });
  const cells = Object.fromEntries(synced.map((r) => [r.cellId, percentiles?.cells[r.cellId]]).filter(([, c]) => c));
  const payload = JSON.stringify({ lang, rules: synced, species: species ?? [], percentiles: cells });
  await BackgroundRunner.dispatchEvent({ label: RUNNER_LABEL, event: 'syncAlerts', details: { payload } });
}
