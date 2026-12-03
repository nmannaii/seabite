// Background alerts (plan Task 31, design §5.7). Runs in @capacitor/background-runner's own JavaScript
// context: no IndexedDB, no DOM, no Angular. scripts/build-runner.mjs bundles it to public/runners/.
// The app copies the rules, spots, species and percentiles here with the "syncAlerts" event.
import { type AlertRule, type RatedTime, alertableHours, alertsToFire, runnerSlot, tunisClock } from '../app/score/alerts.ts';
import type { Place, Species } from '../app/score/model.ts';
import { rateHours } from '../app/score/rate.ts';
import type { PercentileCell } from '../app/score/stars.ts';
import { fetchEnsemble } from '../app/data/ensemble.ts';
import { fetchHours } from '../app/data/open-meteo-hours.ts';

// What the plugin gives this context (README of @capacitor/background-runner).
type Handler = (resolve: () => void, reject: (e: unknown) => void, args: { payload?: string }) => void;
const runner = globalThis as unknown as {
  addEventListener(event: string, handler: Handler): void;
  CapacitorKV: { get(key: string): { value: string } | null; set(key: string, value: string): void };
  CapacitorNotifications: { schedule(notifications: { id: number; title: string; body: string }[]): void };
};

// What data/alerts.ts syncAlertsToRunner sends.
type Synced = {
  lang: 'en' | 'fr' | 'ar';
  rules: { spotId: string; minStars: number; place: Place; cellId: string; name: string }[];
  species: Species[];
  percentiles: Record<string, PercentileCell>;
};
type Fired = Record<string, { at: string; window: string }>; // by spotId

// The runner has no translation files: the three notification texts live here.
const TEXT = {
  en: (spot: string, stars: number, time: string) => `${spot}: ${stars} stars from ${time}`,
  fr: (spot: string, stars: number, time: string) => `${spot} : ${stars} étoiles à partir de ${time}`,
  ar: (spot: string, stars: number, time: string) => `${spot}: ${stars} نجوم ابتداءً من ${time}`,
};

const read = <T>(key: string, fallback: T): T => {
  const stored = runner.CapacitorKV.get(key)?.value;
  return stored ? (JSON.parse(stored) as T) : fallback;
};

runner.addEventListener('syncAlerts', (resolve, _reject, args) => {
  runner.CapacitorKV.set('alerts', args.payload ?? '');
  resolve();
});

runner.addEventListener('checkAlerts', async (resolve, reject) => {
  try {
    const now = new Date();
    const slot = runnerSlot(now, runner.CapacitorKV.get('lastSlot')?.value ?? null);
    const synced = read<Synced | null>('alerts', null);
    if (!slot || !synced || synced.rules.length === 0) return resolve();

    // All spots at once: the system gives a background task little time.
    const forecasts: Record<string, RatedTime[]> = {};
    await Promise.all(synced.rules.map(async ({ spotId, place, cellId }) => {
      const pct = synced.percentiles[cellId];
      if (!pct) return;
      const hours = await fetchHours(place.lat, place.lon);
      const members = await fetchEnsemble(place.lat, place.lon, hours); // null: the single forecast decides
      forecasts[spotId] = alertableHours(hours, rateHours(hours, place, synced.species, pct), members, place.structure);
    }));

    const fired = read<Fired>('fired', {});
    const rules: AlertRule[] = synced.rules.map((r) => ({ spotId: r.spotId, minStars: r.minStars, lastFiredAt: fired[r.spotId]?.at ?? null, lastWindow: fired[r.spotId]?.window ?? null }));
    const toFire = alertsToFire(rules, forecasts, now);
    runner.CapacitorNotifications.schedule(toFire.map(({ rule, hour }, i) => {
      const name = synced.rules.find((r) => r.spotId === rule.spotId)!.name;
      return { id: (now.getTime() % 1_000_000) * 10 + i, title: 'Seabite', body: TEXT[synced.lang](name, hour.stars, tunisClock(hour.time)) };
    }));
    for (const { rule, hour } of toFire) fired[rule.spotId] = { at: now.toISOString(), window: hour.time };
    runner.CapacitorKV.set('fired', JSON.stringify(fired));
    runner.CapacitorKV.set('lastSlot', slot); // only after success: a failed check retries within the hour
    resolve();
  } catch (e) {
    reject(e); // no network: the next slot tries again
  }
});
