import { describe, expect, it } from 'vitest';
import type { Spot } from '../data/static-data';
import { distanceKm, rankSpots } from './rank.ts';

const spot = (id: string, lat: number, lon: number, cellId = 'c1', restricted = false): Spot => ({
  id, names: { en: id, fr: id, ar: id }, lat, lon, structure: 'pier', shoreNormalDeg: 90, depth50m: -5,
  governorate: 'nabeul', cellId, staticScore: 0.64, restricted, source: 'osm',
});
const centre = { lat: 36.85, lon: 11.1 };
const byCell = (m: Record<string, number>) => (s: Spot) => m[s.cellId] ?? 0;

describe('rankSpots (spec 10 §5)', () => {
  it('ranks the closer of two equal spots higher', () => {
    const r = rankSpots([spot('far', 36.95, 11.1), spot('near', 36.86, 11.1)], centre, byCell({ c1: 80 }), 25);
    expect(r.map((x) => x.spot.id)).toEqual(['near', 'far']);
    expect(r[0].score).toBeCloseTo(Math.sqrt(0.64) * 0.8 * Math.exp(-r[0].distanceKm / 15), 6);
  });

  it('never returns a restricted spot', () => {
    expect(rankSpots([spot('mpa', 36.86, 11.1, 'c1', true)], centre, byCell({ c1: 80 }), 25)).toEqual([]);
  });

  it('excludes a spot 26 km away for a 25 km radius', () => {
    const lat = centre.lat + 26 / 111.2;
    expect(distanceKm(centre, { lat, lon: centre.lon })).toBeCloseTo(26, 0);
    expect(rankSpots([spot('x', lat, 11.1)], centre, byCell({ c1: 80 }), 25)).toEqual([]);
  });

  it('puts spots of a cell with percentile 0 last', () => {
    const r = rankSpots([spot('zero', 36.86, 11.1, 'c0'), spot('good', 36.95, 11.1, 'c1')], centre, byCell({ c0: 0, c1: 50 }), 25);
    expect(r.map((x) => x.spot.id)).toEqual(['good', 'zero']);
  });
});
