import { bestWindows, confidenceFrom, percentileFromDeciles, starLabelKey, starsFromPercentile } from './stars.ts';

function hoursWithPercentiles(ps: number[], dangerousAt: number[] = []) {
  return ps.map((percentile, h) => ({
    time: new Date(Date.UTC(2026, 5, 21, h)).toISOString(),
    percentile,
    dangerous: dangerousAt.includes(h),
  }));
}

describe('stars', () => {
  const d = [0, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0, 1.1, 1.25, 1.5, 3.0];

  it('places a rate among the month deciles', () => {
    expect(percentileFromDeciles(1.0, d)).toBeCloseTo(60, 6);
    expect(percentileFromDeciles(1.05, d)).toBeCloseTo(65, 6);
    expect(percentileFromDeciles(-1, d)).toBe(0);
    expect(percentileFromDeciles(4, d)).toBe(100);
  });

  it('turns a percentile into 1–5 stars', () => {
    expect([19, 20, 59.9, 60, 80].map(starsFromPercentile)).toEqual([1, 2, 3, 4, 5]);
    expect(starLabelKey(5)).toBe('stars.5');
  });

  it('confidence from the spread of the ensemble', () => {
    expect(confidenceFrom([50, 52, 55, 58, 60])).toBe('high');
    expect(confidenceFrom([40, 50, 60, 70, 75])).toBe('medium');
    expect(confidenceFrom([10, 30, 50, 70, 90])).toBe('low');
  });

  it('best 3-hour windows, best first', () => {
    const w = bestWindows(hoursWithPercentiles([10, 10, 90, 90, 90, 10, 50, 50, 50, 10]));
    expect(w[0].percentile).toBe(90);
    expect(w[0].start).toBe('2026-06-21T02:00:00.000Z');
    expect(w[0].end).toBe('2026-06-21T05:00:00.000Z');
    expect(w[1].percentile).toBe(50);
  });

  it('never proposes a window with a dangerous hour', () => {
    const w = bestWindows(hoursWithPercentiles([10, 10, 90, 90, 90, 10, 50, 50, 50, 10], [3]));
    expect(w[0].percentile).toBe(50);
  });
});
