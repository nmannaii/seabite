import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkSpecies } from './build-species.ts';

const good = {
  id: 'sparus-aurata', scientific: 'Sparus aurata', names: { en: 'Gilthead seabream', fr: 'Dorade royale', ar: 'وراطة' },
  group: 'sparid', temp: { min: 10, prefMin: 14, prefMax: 22, max: 28 },
  season: [0.5, 0.4, 0.3, 0.3, 0.4, 0.6, 0.8, 1, 0.9, 0.8, 0.7, 0.6], minSizeCm: null, sizeRef: null,
  sources: ['https://www.fishbase.se/summary/Sparus-aurata.html'],
};

test('accepts a complete species', () => assert.deepEqual(checkSpecies(good), []));

test('envelope must be ordered min < prefMin ≤ prefMax < max', () =>
  assert.match(checkSpecies({ ...good, temp: { min: 15, prefMin: 14, prefMax: 22, max: 28 } }).join(), /temp/));

test('a missing envelope is reported, never defaulted', () =>
  assert.match(checkSpecies({ ...good, temp: null }).join(), /temp/));

test('season has 12 values in 0..1 with max 1', () => {
  assert.match(checkSpecies({ ...good, season: [1, 1] }).join(), /season/);
  assert.match(checkSpecies({ ...good, season: Array(12).fill(0.5) }).join(), /season/);
});

test('names, group and sources are required', () => {
  assert.match(checkSpecies({ ...good, names: { en: 'x', fr: '', ar: 'y' } }).join(), /names/);
  assert.match(checkSpecies({ ...good, group: 'whale' }).join(), /group/);
  assert.match(checkSpecies({ ...good, sources: [] }).join(), /sources/);
});

test('a legal size needs its reference', () =>
  assert.match(checkSpecies({ ...good, minSizeCm: 20, sizeRef: null }).join(), /sizeRef/));
