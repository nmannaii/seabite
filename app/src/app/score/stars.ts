// Stars, confidence and best windows (spec 14 §6).
import { quantile } from './factors.ts';
import type { CovKey, Group } from './model.ts';

// One month of one forecast cell in site/percentiles.json (built by data/percentiles, plan Task 15):
// covariate means to centre on, and per species group the deciles of the hourly rate over the hindcast.
export type PercentileMonth = {
  means: Record<CovKey, number>;
  groups: Partial<Record<Group | 'any', { deciles: number[]; tempMean: number }>>;
};
export type PercentileCell = Record<string, PercentileMonth>; // keyed by month '1'…'12'

// 14 §6.1: where this hour's rate falls among the month's rates over the hindcast.
// deciles = 11 values, the 0th, 10th … 100th percentile; linear in between, clamped to 0–100.
export function percentileFromDeciles(rate: number, deciles: number[]): number {
  if (rate <= deciles[0]) return 0;
  if (rate >= deciles[10]) return 100;
  for (let i = 0; i < 10; i++) {
    const [lo, hi] = [deciles[i], deciles[i + 1]];
    if (rate <= hi) return 10 * i + (hi === lo ? 0 : (10 * (rate - lo)) / (hi - lo));
  }
  return 100;
}

export type Stars = 1 | 2 | 3 | 4 | 5;

// 14 §6.2: each star is a fifth of the month's hours.
export function starsFromPercentile(p: number): Stars {
  if (p < 20) return 1;
  if (p < 40) return 2;
  if (p < 60) return 3;
  if (p < 80) return 4;
  return 5;
}

// Translation key of the plain label: "Poor" … "One of the best times this month".
export function starLabelKey(stars: Stars): string {
  return `stars.${stars}`;
}

// 14 §6.4: the spread of the ensemble members' percentiles (p90 − p10) says how sure the forecast is.
export function confidenceFrom(percentiles: number[]): 'high' | 'medium' | 'low' {
  const spread = quantile(percentiles, 0.9) - quantile(percentiles, 0.1);
  if (spread < 20) return 'high';
  if (spread <= 40) return 'medium';
  return 'low';
}

// Non-overlapping 3-hour windows with the best mean percentile, best first.
// A window that contains a dangerous hour is never proposed.
export function bestWindows(
  hours: { time: string; percentile: number; dangerous: boolean }[],
  max = 3,
): { start: string; end: string; percentile: number }[] {
  const LENGTH = 3;
  const candidates = [];
  for (let i = 0; i + LENGTH <= hours.length; i++) {
    const slice = hours.slice(i, i + LENGTH);
    if (slice.some((h) => h.dangerous)) continue;
    candidates.push({ first: i, percentile: slice.reduce((sum, h) => sum + h.percentile, 0) / LENGTH });
  }
  candidates.sort((a, b) => b.percentile - a.percentile);

  const picked: typeof candidates = [];
  for (const c of candidates) {
    if (picked.length === max) break;
    if (picked.every((p) => Math.abs(p.first - c.first) >= LENGTH)) picked.push(c);
  }
  return picked.map((c) => ({
    start: hours[c.first].time,
    end: new Date(Date.parse(hours[c.first + LENGTH - 1].time) + 3_600_000).toISOString(),
    percentile: c.percentile,
  }));
}
