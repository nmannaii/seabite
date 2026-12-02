// The catch-rate model (spec 14 §1–2, §6.3): log R = Σ β·(x − mean), so each factor's share is exact.
import { lightPeriod, moonFraction, moonTransits, nearTransit } from './astro.ts';
import { type Envelope, thermalSuitability, windComponents } from './factors.ts';
import { priorsFor } from './priors.ts';
import { tideFlow } from './tide.ts';

// One forecast hour. Marine values are null where the model has no sea data (near land): never 0.
export type Hour = {
  time: string;
  windKmh: number;
  gustKmh: number;
  windFromDeg: number;
  cloudPct: number;
  pressureHpa: number;
  weatherCode: number;
  hsM: number | null;
  periodS: number | null;
  peakPeriodS: number | null;
  sstC: number | null;
  currentKmh: number | null;
  seaLevelM: number | null;
};

export type Structure = 'beach' | 'rocks' | 'pier' | 'harbour' | 'other';
export type Place = { lat: number; lon: number; shoreNormalDeg: number | null; structure: Structure; gabes: boolean };

export type Group = 'predator' | 'sparid' | 'bottom' | 'cephalopod';
export type Species = {
  id: string;
  scientific: string;
  names: Record<'en' | 'fr' | 'ar', string>;
  group: Group;
  temp: Envelope;
  season: number[]; // 12 months, 0…1
  minSizeCm: number | null;
  sizeRef: string | null;
  sources: string[];
};

export const COV_KEYS = [
  'temp', 'dawn', 'dusk', 'night', 'cloud', 'tide', 'cur', 'cur2',
  'windOn', 'windOff', 'wind2', 'hs', 'hs2', 'moon', 'moonOverhead', 'pressure',
] as const;
export type CovKey = (typeof COV_KEYS)[number];
export type Covariates = Record<CovKey, number | null>;

// Stars are always computed for this reference place, the same one the percentile job uses (Task 15),
// so a rate and its deciles compare like for like. The real shore and structure feed safety, ranking and "why".
export function starPlace(place: Place): Place {
  return { ...place, shoreNormalDeg: null, structure: 'beach' };
}

// 14 §2.1: log of thermal habitat suitability, floored so a cold or hot sea is "very poor", not −∞.
export function tempCovariate(sstC: number | null, species: Species): number | null {
  return sstC === null ? null : Math.log(Math.max(thermalSuitability(sstC, species.temp), 0.02));
}

export function covariatesForHours(hours: Hour[], place: Place, species: Species): Covariates[] {
  // 14 §2.3: tide only matters in the macro-tidal Gulf of Gabès; needs a complete sea-level series
  const levels = hours.map((h) => h.seaLevelM);
  const flow =
    place.gabes && levels.every((m) => m !== null)
      ? tideFlow(hours.map((h, i) => ({ time: h.time, m: levels[i]! })))
      : hours.map(() => null);
  const transits = hours.length ? moonTransits(new Date(hours[0].time), new Date(hours[hours.length - 1].time), place.lat, place.lon) : [];

  return hours.map((h, i) => {
    const t = new Date(h.time);
    const light = lightPeriod(t, place.lat, place.lon);
    const wind = place.shoreNormalDeg === null ? null : windComponents(h.windKmh, h.windFromDeg, place.shoreNormalDeg);
    const threeHoursAgo = i >= 3 ? hours[i - 3] : null;

    return {
      temp: tempCovariate(h.sstC, species),
      // 14 §2.2: light period dummies, day is the reference
      dawn: light === 'dawn' ? 1 : 0,
      dusk: light === 'dusk' ? 1 : 0,
      night: light === 'night' ? 1 : 0,
      // 14 §2.2: cloud dims daylight (N = cloud fraction); no effect at night
      cloud: light === 'day' ? 1 - 0.75 * Math.pow(h.cloudPct / 100, 3.4) : 0,
      tide: flow[i],
      // 14 §2.4: current as a hump (u and u²)
      cur: h.currentKmh,
      cur2: h.currentKmh === null ? null : h.currentKmh ** 2,
      // 14 §2.5: wind against the shore; direction terms need a shore normal
      windOn: wind ? wind.onshore : null,
      windOff: wind ? wind.offshore : null,
      wind2: h.windKmh ** 2,
      // 14 §2.6: waves as a hump (Hs and Hs²)
      hs: h.hsM,
      hs2: h.hsM === null ? null : h.hsM ** 2,
      // 14 §2.7: moon
      moon: moonFraction(t),
      moonOverhead: nearTransit(t, transits) ? 1 : 0,
      // 14 §2.8: pressure change over 3 h (hourly series)
      pressure: threeHoursAgo ? h.pressureHpa - threeHoursAgo.pressureHpa : null,
    };
  });
}

// 14 §6.3: contribution_k = β_k·(x_k − mean_k); missing covariates (null) are simply left out.
export function relativeRate(
  x: Covariates,
  beta: Record<CovKey, number>,
  means: Record<CovKey, number>,
): { rate: number; contributions: Partial<Record<CovKey, number>> } {
  const contributions: Partial<Record<CovKey, number>> = {};
  let logRate = 0;
  for (const key of Object.keys(x) as CovKey[]) {
    const value = x[key];
    if (value === null || value === undefined || beta[key] === undefined) continue;
    contributions[key] = beta[key] * (value - (means[key] ?? 0));
    logRate += contributions[key];
  }
  return { rate: Math.exp(logRate), contributions };
}

// "Any species" (design §5.8): season-weighted mean of the rates of species in season (season ≥ 0.5).
// When nothing is in season, the plain mean of all of them.
export function anySpeciesRate(rates: { rate: number; season: number }[]): number {
  const inSeason = rates.filter((r) => r.season >= 0.5);
  if (inSeason.length === 0) return rates.reduce((sum, r) => sum + r.rate, 0) / rates.length;
  const weight = inSeason.reduce((sum, r) => sum + r.season, 0);
  return inSeason.reduce((sum, r) => sum + r.rate * r.season, 0) / weight;
}

// Rate of one hour for a group of species ("any" = all of them), as both the app and the percentile job
// compute it: each species gets its own temperature term and group priors, then they are mixed by season.
// `x` holds the covariates that don't depend on the species; `tempMean` is the group's mean temp covariate.
export function groupRate(
  x: Covariates,
  sstC: number | null,
  species: Species[],
  month: number, // 1…12
  place: Place,
  means: Record<CovKey, number>,
  tempMean: number,
): number {
  const rates = species.map((s) => ({
    rate: relativeRate({ ...x, temp: tempCovariate(sstC, s) }, priorsFor(s.group, place.structure, place.gabes), { ...means, temp: tempMean }).rate,
    season: s.season[month - 1],
  }));
  return anySpeciesRate(rates);
}

// The group's temperature term for one hour: season-weighted mean over its species (used for tempMean).
export function groupTempCovariate(sstC: number | null, species: Species[], month: number): number | null {
  if (sstC === null) return null;
  const weight = species.reduce((sum, s) => sum + s.season[month - 1], 0);
  if (weight === 0) return null;
  return species.reduce((sum, s) => sum + tempCovariate(sstC, s)! * s.season[month - 1], 0) / weight;
}
