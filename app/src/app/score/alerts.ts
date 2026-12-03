// Condition alerts for saved spots (plan Task 31, design §5.7): which saved spots should notify now.
// Pure functions: used by the background runner, which has no IndexedDB, no DOM and no Angular.
import type { Hour, Structure } from './model.ts';
import type { RatedHour } from './rate.ts';
import { dangerFromMembers, dangerLevel } from './safety.ts';

// lastFiredAt / lastWindow: when the spot last notified, and for which hour (kept by the runner).
export type AlertRule = { spotId: string; minStars: number; lastFiredAt: string | null; lastWindow: string | null };
export type RatedTime = { time: string; stars: number; dangerous: boolean };

const HOUR_MS = 3_600_000;
const LOOK_AHEAD_MS = 36 * HOUR_MS;
const CHECK_HOURS = [6, 13, 19]; // Tunis time

// Tunisia is UTC+1 all year (no summer time since 2009). A fixed offset rather than Intl, because the
// background runner's JavaScript engine is not guaranteed to have time-zone data.
const tunis = (t: Date | string) => new Date(new Date(t).getTime() + HOUR_MS);
const tunisDay = (t: Date | string) => tunis(t).toISOString().slice(0, 10);
export const tunisClock = (t: Date | string) => tunis(t).toISOString().slice(11, 16); // "06:00"

// The first good hour in the next 36 h for each rule: at least minStars, never a dangerous hour,
// at most one notification per spot per day, and never the same window twice.
export function alertsToFire(rules: AlertRule[], forecasts: Record<string, RatedTime[]>, now: Date): { rule: AlertRule; hour: RatedTime }[] {
  return rules.flatMap((rule) => {
    if (rule.lastFiredAt && tunisDay(rule.lastFiredAt) === tunisDay(now)) return [];
    const hour = (forecasts[rule.spotId] ?? []).find((h) => {
      const ahead = Date.parse(h.time) - now.getTime();
      const announced = rule.lastWindow !== null && Date.parse(h.time) <= Date.parse(rule.lastWindow);
      return ahead > 0 && ahead <= LOOK_AHEAD_MS && h.stars >= rule.minStars && !h.dangerous && !announced;
    });
    return hour ? [{ rule, hour }] : [];
  });
}

// The runner wakes about every hour; it works only at 06, 13 and 19 h Tunis time, once per slot.
// Returns the slot to check (e.g. "2026-12-02T13"), or null.
export function runnerSlot(now: Date, lastSlot: string | null): string | null {
  const hour = tunis(now).getUTCHours();
  if (!CHECK_HOURS.includes(hour)) return null;
  const slot = `${tunisDay(now)}T${String(hour).padStart(2, '0')}`;
  return slot === lastSlot ? null : slot;
}

// The hours a notification may announce: rated, and safe in every way the app checks — the single
// forecast, the ensemble (14 §5.3: any caution counts), and on rocks and piers a known wave height
// (no wave data there means the wave limit could not be checked). `members` aligned with `hours`.
export function alertableHours(hours: Hour[], rated: RatedHour[], members: Hour[][] | null, structure: Structure): RatedTime[] {
  return rated.flatMap((r, i) => {
    if (r.stars === null) return [];
    const ensembleRisk = members !== null && dangerLevel(dangerFromMembers(members.map((m) => m[i]), structure)) !== 'none';
    const wavesUnknown = hours[i].hsM === null && (structure === 'rocks' || structure === 'pier');
    return [{ time: r.time, stars: r.stars, dangerous: r.dangerous || ensembleRisk || wavesUnknown }];
  });
}
