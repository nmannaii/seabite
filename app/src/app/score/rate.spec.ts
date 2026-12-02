import type { Hour, Place, Species } from './model.ts';
import { rateHours } from './rate.ts';
import type { PercentileCell } from './stars.ts';

const hour = (over: Partial<Hour> = {}, h = 10): Hour => ({
  time: new Date(Date.UTC(2026, 5, 21, h)).toISOString(), windKmh: 10, gustKmh: 15, windFromDeg: 90, cloudPct: 20,
  pressureHpa: 1015, weatherCode: 0, hsM: 0.8, periodS: 6, peakPeriodS: 7, sstC: 20, currentKmh: 0.5, seaLevelM: 0, ...over,
});
const place: Place = { lat: 36.85, lon: 11.1, shoreNormalDeg: 90, structure: 'rocks', gabes: false };
const bass: Species = {
  id: 'bass', scientific: 'Dicentrarchus labrax', names: { en: 'Sea bass', fr: 'Loup', ar: 'قاروص' }, group: 'predator',
  temp: { min: 8, prefMin: 12, prefMax: 22, max: 28 }, season: Array(12).fill(1), minSizeCm: null, sizeRef: null, sources: ['t'],
};
const zeroMeans = Object.fromEntries(['temp', 'dawn', 'dusk', 'night', 'cloud', 'tide', 'cur', 'cur2', 'windOn', 'windOff', 'wind2', 'hs', 'hs2', 'moon', 'moonOverhead', 'pressure'].map((k) => [k, 0])) as any;
const pct: PercentileCell = { '6': { means: zeroMeans, groups: { predator: { deciles: [0, 0.2, 0.4, 0.6, 0.8, 1, 1.2, 1.4, 1.6, 1.8, 2], tempMean: 0 } } } };

describe('rateHours', () => {
  it('gives each hour a percentile, stars, danger and reasons', () => {
    const [r] = rateHours([hour()], place, [bass], pct);
    expect(r.percentile).not.toBeNull();
    expect(r.stars).toBeGreaterThanOrEqual(1);
    expect(r.dangerous).toBe(false);
    expect(Object.keys(r.contributions).length).toBeGreaterThan(3);
  });

  it('stars ignore the real shore and structure; danger uses them', () => {
    const [a] = rateHours([hour({ hsM: 1.9 })], place, [bass], pct);
    const [b] = rateHours([hour({ hsM: 1.9 })], { ...place, structure: 'beach', shoreNormalDeg: 270 }, [bass], pct);
    expect(a.percentile).toBe(b.percentile);
    expect(a.dangerous).toBe(true); // 1.9 m on rocks
    expect(b.dangerous).toBe(false);
  });

  it('no stars without percentiles for that month', () => {
    const [r] = rateHours([hour()], place, [bass], {});
    expect(r.percentile).toBeNull();
    expect(r.stars).toBeNull();
  });
});
