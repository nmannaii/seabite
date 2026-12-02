import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seasonCurve } from './fetch-season.ts';

test('recovers a smooth season and scales it to a maximum of 1', () => {
  // true share peaks in August (month index 7)
  const totals = Array(12).fill(1000);
  const counts = totals.map((t, m) => Math.round(t * 0.05 * Math.exp(0.8 * Math.cos((2 * Math.PI * (m - 7)) / 12))));
  const s = seasonCurve(counts, totals);
  assert.equal(s.length, 12);
  assert.equal(Math.max(...s), 1);
  assert.equal(s.indexOf(1), 7);
  assert.ok(s[1] < 0.3); // February is low
});

test('months with no records do not break the fit', () => {
  const s = seasonCurve([0, 0, 1, 5, 9, 12, 15, 14, 8, 3, 0, 0], Array(12).fill(100));
  assert.ok(s.every((v) => Number.isFinite(v) && v >= 0 && v <= 1));
});
