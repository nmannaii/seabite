// Prior effect sizes β (log scale) used as the model's coefficients in v1 (design §5.4).
// β = 0.1 means about +10 % catch rate per unit of the covariate.
import type { CovKey, Group, Structure } from './model.ts';

// 14 §2.2: diel activity by species group (day is the reference)
const LIGHT: Record<Group, { dawn: number; dusk: number; night: number }> = {
  predator: { dawn: 0.4, dusk: 0.4, night: 0.2 },
  sparid: { dawn: -0.1, dusk: 0.0, night: -0.5 },
  bottom: { dawn: 0.1, dusk: 0.2, night: 0.3 },
  cephalopod: { dawn: 0.2, dusk: 0.4, night: 0.5 },
};

// 14 §2.6: wave hump by structure (some swell helps surfcasting; harbours want calm water)
const WAVES: Record<Structure, { hs: number; hs2: number }> = {
  beach: { hs: 0.6, hs2: -0.2 },
  rocks: { hs: 0.4, hs2: -0.25 },
  pier: { hs: 0.4, hs2: -0.25 },
  harbour: { hs: 0, hs2: -0.3 },
  other: { hs: 0, hs2: -0.3 },
};

export function priorsFor(group: Group, structure: Structure, gabes: boolean): Record<CovKey, number> {
  return {
    temp: 1.0, // prior, 14 §2.1 (rate ∝ habitat suitability)
    ...LIGHT[group], // prior, 14 §2.2
    cloud: -0.3, // prior, 14 §2.2
    tide: gabes ? 0.3 : 0, // prior, 14 §2.3 (Gulf of Gabès only)
    cur: 0.4, // prior, 14 §2.4
    cur2: -0.2, // prior, 14 §2.4 (peak near 1 km/h)
    windOn: 0.02, // prior, 14 §2.5 (per km/h)
    windOff: 0, // prior, 14 §2.5
    wind2: -0.0005, // prior, 14 §2.5
    ...WAVES[structure], // prior, 14 §2.6
    moon: 0, // prior, 14 §2.7 (measured effects ≤ 5 %)
    moonOverhead: 0, // prior, 14 §2.7
    pressure: 0, // prior, 14 §2.8 (no effect found)
  };
}
