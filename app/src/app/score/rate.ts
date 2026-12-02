// Rates every forecast hour for a place: percentile and stars (shared reference place, spec 14 §6),
// danger (real structure, CLAUDE.md limits) and the factor contributions for "why" (real place).
import {
  type CovKey, type Covariates, type Hour, type Place, type Species,
  covariatesForHours, groupRate, relativeRate, tempCovariate,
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

const monthOf = (h: Hour) => new Date(h.time).getUTCMonth() + 1;

// Stars use the reference place of Task 8 (starPlace): the same covariates without the shore direction.
const forStars = (x: Covariates): Covariates => ({ ...x, windOn: null, windOff: null });

// Percentiles exist per species group, so one species is placed among its group's deciles.
function percentileOf(x: Covariates, h: Hour, place: Place, species: Species[], pct: PercentileCell): number | null {
  const m = monthOf(h);
  const g = pct[m]?.groups[species.length === 1 ? species[0].group : 'any'];
  if (!g) return null;
  const reference = { ...place, shoreNormalDeg: null, structure: 'beach' as const };
  return percentileFromDeciles(groupRate(forStars(x), h.sstC, species, m, reference, pct[m].means, g.tempMean), g.deciles);
}

// `species`: the species asked for, or every species for "any species" (design §5.8).
// `personal`: the owner's own coefficients (Task 28 learn.ts). They change "why" only, never the stars.
export function rateHours(
  hours: Hour[],
  place: Place,
  species: Species[],
  pct: PercentileCell,
  personal: Record<CovKey, number> | null = null,
): RatedHour[] {
  const x = species.length ? covariatesForHours(hours, place, species[0]) : [];
  return hours.map((h, i) => {
    const dangerous = dangerAt(h, place.structure).dangerous;
    const percentile = species.length ? percentileOf(x[i], h, place, species, pct) : null;
    if (percentile === null) return { time: h.time, percentile, stars: null, dangerous, contributions: {} };

    // "why": the species most in season this month, at the real place (shore direction, structure)
    const m = monthOf(h);
    const lead = species.reduce((best, s) => (s.season[m - 1] > best.season[m - 1] ? s : best), species[0]);
    const g = pct[m].groups[species.length === 1 ? lead.group : 'any']!;
    // Personal coefficients replace the priors except temp, which sessions never learn (no species).
    const prior = priorsFor(lead.group, place.structure, place.gabes);
    const beta = personal ? { ...personal, temp: prior.temp } : prior;
    const why = relativeRate({ ...x[i], temp: tempCovariate(h.sstC, lead) }, beta, { ...pct[m].means, temp: g.tempMean });
    return { time: h.time, percentile, stars: starsFromPercentile(percentile), dangerous, contributions: why.contributions };
  });
}

// Percentile of the last hour of `hours` only (cheap: used once per ensemble member for the confidence).
export function lastHourPercentile(hours: Hour[], place: Place, species: Species[], pct: PercentileCell): number | null {
  if (!hours.length || !species.length) return null;
  const x = covariatesForHours(hours, place, species[0]);
  return percentileOf(x[x.length - 1], hours[hours.length - 1], place, species, pct);
}
