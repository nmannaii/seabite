import { describe, expect, it } from 'vitest';
import { COV_KEYS, type CovKey, type Covariates } from './model.ts';
import { fitPersonal } from './learn.ts';
import { rateHours } from './rate.ts';
import forecast from '../data/fixtures/forecast-kelibia.json';

const zeros = () => Object.fromEntries(COV_KEYS.map((k) => [k, 0])) as Record<CovKey, number>;
const ones = () => Object.fromEntries(COV_KEYS.map((k) => [k, 1])) as Record<CovKey, number>;
const nulls = () => Object.fromEntries(COV_KEYS.map((k) => [k, null])) as Covariates;

// A small seeded random generator (mulberry32), for repeatable tests.
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Knuth's Poisson sampler, enough for small means
function poisson(mean: number, random: () => number): number {
  const limit = Math.exp(-mean);
  let k = 0;
  let p = random();
  while (p > limit) {
    k++;
    p *= random();
  }
  return k;
}

describe('fitPersonal (Phase A learning, design §5.4)', () => {
  it('returns the prior mean exactly without sessions', () => {
    const prior = { mean: { ...zeros(), dawn: 0.4 }, sd: ones() };
    expect(fitPersonal([], prior)).toEqual(prior.mean);
  });

  it('recovers a dawn effect of 0.7 from 400 sessions', () => {
    const random = mulberry32(42);
    const rows = Array.from({ length: 400 }, () => {
      const dawn = random() < 0.4 ? 1 : 0;
      const hours = 1 + Math.floor(random() * 4);
      const x = { ...nulls(), dawn, cloud: random() };
      return { x, hours, catches: poisson(hours * Math.exp(-0.5 + 0.7 * dawn), random) };
    });
    const beta = fitPersonal(rows, { mean: zeros(), sd: ones() });
    expect(Math.abs(beta.dawn - 0.7)).toBeLessThan(0.15);
    expect(Math.abs(beta.cloud)).toBeLessThan(0.3);
    expect(beta.moon).toBe(0); // no data on a key: the prior stays
  });

  it('never changes the stars', () => {
    const hours = forecast.hourly.time.slice(0, 24).map((t: string, i: number) => ({
      time: new Date(`${t}:00Z`).toISOString(), windKmh: 10, windFromDeg: 90, gustKmh: 15, cloudPct: forecast.hourly.cloud_cover[i],
      pressureHpa: 1015, weatherCode: 0, hsM: 0.5, periodS: 5, peakPeriodS: 6, sstC: 18, currentKmh: null, seaLevelM: null,
    }));
    const place = { lat: 36.85, lon: 11.1, shoreNormalDeg: 90, structure: 'pier' as const, gabes: false };
    const species = [{ id: 'bass', scientific: 'x', names: { en: 'b', fr: 'b', ar: 'b' }, group: 'predator' as const,
      temp: { min: 8, prefMin: 12, prefMax: 22, max: 28 }, season: Array(12).fill(1), minSizeCm: null, sizeRef: null, sources: [] }];
    const month = { means: zeros(), groups: { predator: { deciles: [0, 0.2, 0.4, 0.6, 0.8, 1, 1.2, 1.4, 1.6, 1.8, 2], tempMean: 0 } } };
    const pct = Object.fromEntries(Array.from({ length: 12 }, (_, m) => [String(m + 1), month]));
    const before = rateHours(hours, place, species, pct).map((h) => h.stars);
    fitPersonal([{ x: { ...nulls(), dawn: 1 }, hours: 2, catches: 5 }], { mean: zeros(), sd: ones() });
    expect(rateHours(hours, place, species, pct).map((h) => h.stars)).toEqual(before);
  });
});
