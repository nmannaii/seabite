// "Why?" sentences (spec 14 §6.3, plan Task 16): the factors that push this hour's rate up the most,
// and the one that pulls it down the most, as translation keys `why.<factor>.up|down`.
import type { CovKey } from './model.ts';

const MIN_EFFECT = 0.05; // log scale, about ±5 %: smaller effects are not worth a sentence

export function explain(contributions: Partial<Record<CovKey, number>>): string[] {
  const entries = Object.entries(contributions) as [CovKey, number][];
  const up = entries.filter(([, v]) => v >= MIN_EFFECT).sort((a, b) => b[1] - a[1]).slice(0, 3);
  const down = entries.filter(([, v]) => v <= -MIN_EFFECT).sort((a, b) => a[1] - b[1]).slice(0, 1);
  return [...up.map(([k]) => `why.${k}.up`), ...down.map(([k]) => `why.${k}.down`)];
}
