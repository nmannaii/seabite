import { hourDanger, isDangerDay, rateAllHours, rateNow, safeRunStart } from './rate-now';
import type { Hour } from '../score/model';

const NOW = Date.parse('2026-12-05T08:00:00Z'); // 09:00 in Tunis

const hour = (extra: Partial<Hour> = {}, offsetH = 0): Hour => ({
  time: new Date(NOW + offsetH * 3600_000).toISOString(), windKmh: 10, gustKmh: 20, windFromDeg: 0, cloudPct: 0, pressureHpa: 1015, weatherCode: 0,
  hsM: 0.5, periodS: 5, peakPeriodS: 6, sstC: 18, currentKmh: 0, seaLevelM: 0, ...extra,
});
// 48 hours from now; `gustAt(i)` sets each hour's gust.
const hours = (gustAt: (i: number) => number = () => 20) => Array.from({ length: 48 }, (_, i) => hour({ gustKmh: gustAt(i) }, i));
// 51 ensemble members, the first `windy` of them gusting 50 at every hour.
const members = (base: Hour[], windy: number) =>
  Array.from({ length: 51 }, (_, m) => base.map((h) => ({ ...h, gustKmh: m < windy ? 50 : 20 })));
const where = { lat: 36.85, lon: 11.1 };
const fresh = new Date(NOW - 3600_000).toISOString();

describe('rateNow', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(NOW);
  });
  afterEach(() => vi.useRealTimers());

  it('says when the wave height is unknown, so the screen can warn next to the danger state', () => {
    expect(rateNow([hour({ hsM: null })], fresh, where, null, null, null, null).wavesUnknown).toBe(true);
    expect(rateNow([hour()], fresh, where, null, null, null, null).wavesUnknown).toBe(false);
  });

  // simple-ui §Safety display: a main-forecast hit can never be cleared by the ensemble (Review Focus 1)
  it('is in danger when the main forecast breaks a limit even if every ensemble member is calm', () => {
    const base = hours(() => 50);
    const calmMembers = members(base, 0).map((m) => m.map((h) => ({ ...h, gustKmh: 20 })));
    const r = rateNow(base, fresh, where, null, null, null, calmMembers);
    expect(r.danger.level).toBe('danger');
    expect(r.danger.causes).toContain('gust');
  });

  it('uses the ensemble share when the main forecast is calm (14 §5.3)', () => {
    const base = hours();
    expect(rateNow(base, fresh, where, null, null, null, members(base, 8)).danger.level).toBe('caution');
    expect(rateNow(base, fresh, where, null, null, null, members(base, 20)).danger.level).toBe('danger');
    expect(rateNow(base, fresh, where, null, null, null, members(base, 0)).danger.level).toBe('none');
  });

  it('names the first dangerous hour later today, not tomorrow', () => {
    const later = hours((i) => (i === 3 ? 50 : 20));
    expect(rateNow(later, fresh, where, null, null, null, null).laterDanger).toBe(later[3].time);
    const tomorrow = hours((i) => (i === 24 ? 50 : 20)); // 09:00 tomorrow in Tunis
    expect(rateNow(tomorrow, fresh, where, null, null, null, null).laterDanger).toBeNull();
  });

  it('finds the first 3 safe hours in a row, or none', () => {
    const calmer = hours((i) => (i <= 4 ? 50 : 20));
    expect(rateNow(calmer, fresh, where, null, null, null, null).nextSafe).toBe(calmer[5].time);
    expect(rateNow(hours(() => 50), fresh, where, null, null, null, null).nextSafe).toBeNull();
  });

  // simple-ui §Old data (Review Focus 2)
  it('marks a forecast older than 12 hours as stale', () => {
    const old = new Date(NOW - 13 * 3600_000).toISOString();
    expect(rateNow(hours(), old, where, null, null, null, null).stale).toBe(true);
    expect(rateNow(hours(), fresh, where, null, null, null, null).stale).toBe(false);
  });
});

describe('hourDanger', () => {
  it('lets a main-forecast hit win over a calm ensemble', () => {
    const base = hours(() => 50);
    const calm = members(base, 0).map((m) => m.map((h) => ({ ...h, gustKmh: 20 })));
    expect(hourDanger(base, calm, 0, 'rocks')).toBe('danger');
    expect(hourDanger(hours(), null, 0, 'rocks')).toBe('none');
  });
});

// simple-ui §Safety display: one rule for "3 safe hours in a row" and danger days
describe('safeRunStart and isDangerDay', () => {
  it('finds the first 3 safe hours in a row from a start index', () => {
    expect(safeRunStart([true, false, false, false])).toBe(1);
    expect(safeRunStart([false, false, false, true, false, false, false], 1)).toBe(4);
    expect(safeRunStart([false, false, true])).toBe(-1);
  });

  it('a day is danger only when some hour is and no safe run exists', () => {
    expect(isDangerDay([true, false, true, false])).toBe(true);
    expect(isDangerDay([true, false, false, false])).toBe(false);
    expect(isDangerDay([false, false])).toBe(false);
  });
});

// The strip, week bars and Day detail read one danger flag, ensemble included (simple-ui §Safety display)
describe('rateAllHours', () => {
  it('marks an hour dangerous when 30 % or more of the members are, even with a calm main forecast', () => {
    const base = hours();
    expect(rateAllHours(base, where, null, null, null, members(base, 20)).every((r) => r.dangerous)).toBe(true);
    expect(rateAllHours(base, where, null, null, null, members(base, 5)).some((r) => r.dangerous)).toBe(false);
    expect(rateAllHours(hours(() => 50), where, null, null, null).every((r) => r.dangerous)).toBe(true);
  });
});
