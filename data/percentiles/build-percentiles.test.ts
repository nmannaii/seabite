import { test } from 'node:test';
import assert from 'node:assert/strict';
import { percentilesForCell } from './build-percentiles.ts';
import type { Hour, Species } from '../../app/src/app/score/model.ts';

// Two years of synthetic hourly weather for one cell, with a seeded generator (mulberry32).
function rng(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hindcast(seed: number): Hour[] {
  const r = rng(seed);
  return Array.from({ length: 2 * 365 * 24 }, (_, h) => ({
    time: new Date(Date.UTC(2020, 0, 1, h)).toISOString(),
    windKmh: 30 * r(), gustKmh: 45 * r(), windFromDeg: 360 * r(), cloudPct: 100 * r(),
    pressureHpa: 1000 + 30 * r(), weatherCode: 0, hsM: 2 * r(), periodS: 4 + 6 * r(), peakPeriodS: 5 + 6 * r(),
    sstC: 14 + 12 * r(), currentKmh: r(), seaLevelM: 0.3 * Math.sin((2 * Math.PI * h) / 12.42),
  }));
}
const species = (id: string, group: Species['group']): Species => ({
  id, scientific: id, names: { en: id, fr: id, ar: id }, group, temp: { min: 10, prefMin: 15, prefMax: 22, max: 28 },
  season: Array(12).fill(1), minSizeCm: null, sizeRef: null, sources: ['test'],
});
const SPECIES = [species('a', 'predator'), species('b', 'sparid'), species('c', 'cephalopod')];
const COV_KEYS = ['temp', 'dawn', 'dusk', 'night', 'cloud', 'tide', 'cur', 'cur2', 'windOn', 'windOff', 'wind2', 'hs', 'hs2', 'moon', 'moonOverhead', 'pressure'];

for (const [seed, cell] of [[1, { id: '36.85_11.15', lat: 36.85, lon: 11.15, gabes: false }], [2, { id: '33.95_10.35', lat: 33.95, lon: 10.35, gabes: true }]] as const) {
  test(`deciles and means for cell ${cell.id}`, () => {
    const result = percentilesForCell(hindcast(seed), cell, SPECIES);
    assert.deepEqual(Object.keys(result).sort((a, b) => +a - +b), ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12']);
    for (const month of Object.values(result)) {
      assert.deepEqual(Object.keys(month.means).sort(), [...COV_KEYS].sort());
      assert.deepEqual(Object.keys(month.groups).sort(), ['any', 'cephalopod', 'predator', 'sparid']);
      for (const g of Object.values(month.groups)) {
        assert.equal(g.deciles.length, 11);
        for (let i = 1; i < 11; i++) assert.ok(g.deciles[i] >= g.deciles[i - 1]);
        assert.ok(Number.isFinite(g.tempMean));
      }
    }
  });
}
