// Rates every forecast hour for a place: percentile and stars (shared reference place, spec 14 §6),
// danger (real structure, CLAUDE.md limits) and the factor contributions for "why" (real place).
import {
  type CovKey, type Hour, type Place, type Species,
  covariatesForHours, groupRate, relativeRate, starPlace,
} from './model.ts';
import { priorsFor } from './priors.ts';
import { dangerAt } from './safety.ts';
import { type PercentileCell, type Stars, percentileFromDeciles, starsFromPercentile } from './stars.ts';

export type RatedHour = {
  time: string;
  percentile: number | null; // null = no percentiles for this month yet (never a made-up star)
  stars: Stars | null;
  dangerous: boolean;
  contributions: Partial<Record<CovKey, number>>;
};

// `species`: the species asked for, or every species for "any species" (design §5.8).
// Percentiles exist per species group, so one species is placed among its group's deciles.
export function rateHours(hours: Hour[], place: Place, species: Species[], pct: PercentileCell): RatedHour[] {
  if (hours.length === 0) return [];
  const reference = starPlace(place);
  const group = species.length === 1 ? species[0].group : 'any';
  const xStars = covariatesForHours(hours, reference, species[0]);
  // "why" uses the species most in season this month, at the real place (shore direction, structure)
  const month = (h: Hour) => new Date(h.time).getUTCMonth() + 1;
  const lead = (m: number) => species.reduce((best, s) => (s.season[m - 1] > best.season[m - 1] ? s : best), species[0]);
  const xReal = covariatesForHours(hours, place, lead(month(hours[0])));

  return hours.map((h, i) => {
    const m = month(h);
    const stats = pct[m];
    const g = stats?.groups[group];
    const dangerous = dangerAt(h, place.structure).dangerous;
    if (!stats || !g) return { time: h.time, percentile: null, stars: null, dangerous, contributions: {} };

    const rate = groupRate(xStars[i], h.sstC, species, m, reference, stats.means, g.tempMean);
    const percentile = percentileFromDeciles(rate, g.deciles);
    const s = lead(m);
    const why = relativeRate(xReal[i], priorsFor(s.group, place.structure, place.gabes), { ...stats.means, temp: g.tempMean });
    return { time: h.time, percentile, stars: starsFromPercentile(percentile), dangerous, contributions: why.contributions };
  });
}
