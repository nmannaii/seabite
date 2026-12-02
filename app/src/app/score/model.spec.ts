import { anySpeciesRate, covariatesForHours, relativeRate, starPlace, type Covariates, type Hour, type Place, type Species } from './model.ts';
import { priorsFor } from './priors.ts';

function hour(over: Partial<Hour> = {}, time = '2026-06-21T11:00:00Z'): Hour {
  return {
    time, windKmh: 10, gustKmh: 15, windFromDeg: 90, cloudPct: 20, pressureHpa: 1015, weatherCode: 0,
    hsM: 0.8, periodS: 6, peakPeriodS: 7, sstC: 20, currentKmh: 0.5, seaLevelM: 0, ...over,
  };
}

// 48 hours with an M2 tide (period 12.42 h, 0.5 m amplitude)
const series48h: Hour[] = Array.from({ length: 48 }, (_, h) =>
  hour({ seaLevelM: 0.5 * Math.sin((2 * Math.PI * h) / 12.42) }, new Date(Date.UTC(2026, 5, 21, h)).toISOString()),
);

const place: Place = { lat: 36.85, lon: 11.1, shoreNormalDeg: 90, structure: 'beach', gabes: false };
const seaBass: Species = {
  id: 'dicentrarchus-labrax', scientific: 'Dicentrarchus labrax', names: { en: 'Sea bass', fr: 'Loup', ar: 'قاروص' },
  group: 'predator', temp: { min: 8, prefMin: 12, prefMax: 22, max: 28 }, season: Array(12).fill(1),
  minSizeCm: null, sizeRef: null, sources: ['test'],
};
const zeros = {} as Record<keyof Covariates, number>;

describe('catch-rate model', () => {
  it('adds contributions on the log scale', () => {
    const x = { temp: 0, dawn: 1 } as Covariates;
    const means = { temp: Math.log(0.5), dawn: 0.2 } as any;
    const r = relativeRate(x, { temp: 1, dawn: 0.4 } as any, means);
    expect(r.contributions.temp).toBeCloseTo(0.6931, 4);
    expect(r.contributions.dawn).toBeCloseTo(0.32, 6);
    expect(r.rate).toBeCloseTo(2.7543, 4);
  });

  it('drops missing marine data (Review Focus 2)', () => {
    const [x] = covariatesForHours([hour({ hsM: null, sstC: null, currentKmh: null })], place, seaBass);
    expect(x.hs).toBeNull();
    expect(x.temp).toBeNull();
    expect(x.cur).toBeNull();
    expect(Number.isFinite(relativeRate(x, priorsFor('predator', 'beach', false), zeros).rate)).toBe(true);
  });

  it('tide only in the Gulf of Gabès', () => {
    expect(covariatesForHours(series48h, { ...place, gabes: false }, seaBass)[10].tide).toBeNull();
    expect(covariatesForHours(series48h, { ...place, gabes: true }, seaBass)[10].tide).not.toBeNull();
  });

  it('wind direction terms need a shore normal', () => {
    const [withNormal] = covariatesForHours([hour({ windKmh: 20, windFromDeg: 90 })], place, seaBass);
    expect(withNormal.windOn).toBe(20);
    const [x] = covariatesForHours([hour()], starPlace(place), seaBass);
    expect(x.windOn).toBeNull();
    expect(x.wind2).toBe(100);
  });

  it('pressure change needs 3 hours of history', () => {
    const xs = covariatesForHours(series48h.map((h, i) => ({ ...h, pressureHpa: 1015 - i })), place, seaBass);
    expect(xs[2].pressure).toBeNull();
    expect(xs[3].pressure).toBe(-3);
  });

  it('mixes species by season', () =>
    expect(anySpeciesRate([{ rate: 2, season: 1 }, { rate: 1, season: 0.5 }, { rate: 9, season: 0.1 }])).toBeCloseTo(5 / 3, 6));

  it('stars use a reference place', () =>
    expect(starPlace({ ...place, structure: 'rocks' })).toEqual({ ...place, shoreNormalDeg: null, structure: 'beach' }));

  it('priors follow the plan table', () => {
    const p = priorsFor('sparid', 'rocks', true);
    expect(p.dawn).toBe(-0.1);
    expect(p.night).toBe(-0.5);
    expect(p.tide).toBe(0.3);
    expect(p.hs).toBe(0.4);
    expect(p.hs2).toBe(-0.25);
    expect(priorsFor('predator', 'beach', false).tide).toBe(0);
  });
});
