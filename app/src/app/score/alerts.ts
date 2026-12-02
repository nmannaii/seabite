// Condition alerts for saved spots (plan Task 31, design §5.7): which rules should notify now.
// Pure functions: used by the background runner, which has no IndexedDB, no DOM and no Angular.

export type AlertRule = { id: string; spotId: string; minStars: number; days: number[] | null; lastFiredAt: string | null };
export type RatedTime = { time: string; stars: number; dangerous: boolean };

const HOUR_MS = 3_600_000;
const LOOK_AHEAD_MS = 36 * HOUR_MS;
const CHECK_HOURS = [6, 13, 19]; // Tunis time

// Tunisia is UTC+1 all year (no summer time since 2009). A fixed offset, because the runner may lack Intl.
const tunis = (t: Date | string) => new Date(new Date(t).getTime() + HOUR_MS);
const tunisDay = (t: Date | string) => tunis(t).toISOString().slice(0, 10);

// The first good hour in the next 36 h for each rule: at least minStars, never a dangerous hour,
// on one of the chosen weekdays (0 = Sunday), and at most one notification per rule per day.
export function alertsToFire(rules: AlertRule[], forecasts: Record<string, RatedTime[]>, now: Date): { ruleId: string; window: string }[] {
  const fired: { ruleId: string; window: string }[] = [];
  for (const rule of rules) {
    if (rule.lastFiredAt && tunisDay(rule.lastFiredAt) === tunisDay(now)) continue;
    const good = (forecasts[rule.spotId] ?? []).find((h) => {
      const ahead = Date.parse(h.time) - now.getTime();
      return ahead > 0 && ahead <= LOOK_AHEAD_MS && h.stars >= rule.minStars && !h.dangerous &&
        (rule.days === null || rule.days.includes(tunis(h.time).getUTCDay()));
    });
    if (good) fired.push({ ruleId: rule.id, window: good.time });
  }
  return fired;
}

// The runner wakes about every hour; it works only at 06, 13 and 19 h Tunis time, once per slot.
// Returns the slot to check (e.g. "2026-12-02T13"), or null.
export function runnerSlot(now: Date, checked: string[]): string | null {
  const hour = tunis(now).getUTCHours();
  if (!CHECK_HOURS.includes(hour)) return null;
  const slot = `${tunisDay(now)}T${String(hour).padStart(2, '0')}`;
  return checked.includes(slot) ? null : slot;
}
