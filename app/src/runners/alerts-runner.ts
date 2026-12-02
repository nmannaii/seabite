// Background alerts (plan Task 31, design §5.7). Runs in @capacitor/background-runner's own JavaScript
// context: no IndexedDB, no DOM, no Angular. scripts/build-runner.mjs bundles it to public/runners/.
// The app copies the rules, spots, species and percentiles here with the "syncAlerts" event.
import { type AlertRule, type RatedTime, alertsToFire, runnerSlot } from '../app/score/alerts.ts';
import type { Species } from '../app/score/model.ts';
import { rateHours } from '../app/score/rate.ts';
import type { PercentileCell } from '../app/score/stars.ts';
import { fetchHours } from '../app/data/open-meteo-hours.ts';
import type { Spot } from '../app/data/static-data.ts';

// What the plugin gives this context (README of @capacitor/background-runner).
type Handler = (resolve: () => void, reject: (e: unknown) => void, args: { payload?: string }) => void;
const runner = globalThis as unknown as {
  addEventListener(event: string, handler: Handler): void;
  CapacitorKV: { get(key: string): { value: string } | null; set(key: string, value: string): void };
  CapacitorNotifications: { schedule(notifications: { id: number; title: string; body: string }[]): void };
};

type RunnerSpot = Pick<Spot, 'lat' | 'lon' | 'structure' | 'shoreNormalDeg' | 'cellId' | 'names'>;
type Synced = {
  lang: 'en' | 'fr' | 'ar';
  rules: (Omit<AlertRule, 'lastFiredAt'> & { spot: RunnerSpot })[];
  species: Species[];
  percentiles: Record<string, PercentileCell>;
};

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
    const checked = read<string[]>('checkedSlots', []);
    const slot = runnerSlot(now, checked);
    const synced = read<Synced | null>('alerts', null);
    if (!slot || !synced || synced.rules.length === 0) return resolve();
    runner.CapacitorKV.set('checkedSlots', JSON.stringify([...checked, slot].slice(-6)));

    const fired = read<Record<string, string>>('lastFiredAt', {});
    const forecasts: Record<string, RatedTime[]> = {};
    for (const rule of synced.rules) {
      const { spot } = rule;
      const pct = synced.percentiles[spot.cellId];
      if (forecasts[rule.spotId] || !pct) continue;
      // gabes only changes the "why" priors, which alerts do not show
      const place = { lat: spot.lat, lon: spot.lon, structure: spot.structure, shoreNormalDeg: spot.shoreNormalDeg, gabes: false };
      const rated = rateHours(await fetchHours(spot.lat, spot.lon), place, synced.species, pct);
      forecasts[rule.spotId] = rated.flatMap((h) => (h.stars === null ? [] : [{ time: h.time, stars: h.stars, dangerous: h.dangerous }]));
    }

    const rules = synced.rules.map((r) => ({ ...r, lastFiredAt: fired[r.id] ?? null }));
    const toFire = alertsToFire(rules, forecasts, now);
    runner.CapacitorNotifications.schedule(
      toFire.map((f, i) => {
        const rule = rules.find((r) => r.id === f.ruleId)!;
        const stars = forecasts[rule.spotId].find((h) => h.time === f.window)!.stars;
        const time = new Date(Date.parse(f.window) + 3_600_000).toISOString().slice(11, 16); // Tunis = UTC+1
        return { id: (now.getTime() % 1_000_000) * 10 + i, title: 'Seabite', body: TEXT[synced.lang](rule.spot.names[synced.lang], stars, time) };
      }),
    );
    for (const f of toFire) fired[f.ruleId] = now.toISOString();
    runner.CapacitorKV.set('lastFiredAt', JSON.stringify(fired));
    resolve();
  } catch (e) {
    reject(e); // no network: the next slot tries again
  }
});
