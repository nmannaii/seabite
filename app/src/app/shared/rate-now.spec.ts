import { rateNow } from './rate-now';
import type { Hour } from '../score/model';

const hour = (extra: Partial<Hour> = {}): Hour => ({
  time: new Date().toISOString(), windKmh: 10, gustKmh: 20, windFromDeg: 0, cloudPct: 0, pressureHpa: 1015, weatherCode: 0,
  hsM: 0.5, periodS: 5, peakPeriodS: 6, sstC: 18, currentKmh: 0, seaLevelM: 0, ...extra,
});

describe('rateNow', () => {
  it('says when the wave height is unknown, so the screen can warn next to the danger state', () => {
    expect(rateNow([hour({ hsM: null })], { lat: 36.85, lon: 11.1 }, null, null, null, null).wavesUnknown).toBe(true);
    expect(rateNow([hour()], { lat: 36.85, lon: 11.1 }, null, null, null, null).wavesUnknown).toBe(false);
  });
});
