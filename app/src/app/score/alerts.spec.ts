import { describe, expect, it } from 'vitest';
import { type AlertRule, alertableHours, alertsToFire, runnerSlot, tunisClock } from './alerts.ts';
import type { Hour } from './model.ts';
import type { RatedHour } from './rate.ts';

const rule = (extra: Partial<AlertRule> = {}): AlertRule => ({ spotId: 's1', minStars: 4, lastFiredAt: null, lastWindow: null, ...extra });
const now = new Date('2026-12-02T15:00:00Z'); // Wednesday 16:00 in Tunis
const hour = (time: string, stars: number, dangerous = false) => ({ time, stars, dangerous });

describe('alertsToFire (design §5.7)', () => {
  it('fires for a 4-star window tomorrow at 06:00', () => {
    const forecasts = { s1: [hour('2026-12-03T03:00:00Z', 2), hour('2026-12-03T05:00:00Z', 4)] };
    expect(alertsToFire([rule()], forecasts, now)).toEqual([{ rule: rule(), hour: hour('2026-12-03T05:00:00Z', 4) }]);
  });

  it('does not fire twice the same day', () => {
    const forecasts = { s1: [hour('2026-12-03T05:00:00Z', 5)] };
    expect(alertsToFire([rule({ lastFiredAt: '2026-12-02T06:00:00Z' })], forecasts, now)).toEqual([]);
  });

  it('never announces the same window again the next day', () => {
    const forecasts = { s1: [hour('2026-12-03T07:00:00Z', 5)] };
    const yesterdayEvening = rule({ lastFiredAt: '2026-12-02T18:00:00Z', lastWindow: '2026-12-03T07:00:00Z' });
    expect(alertsToFire([yesterdayEvening], forecasts, new Date('2026-12-03T05:00:00Z'))).toEqual([]);
  });

  it('never fires on a dangerous hour, nor beyond 36 hours', () => {
    const forecasts = { s1: [hour('2026-12-03T05:00:00Z', 5, true), hour('2026-12-04T05:00:00Z', 5)] };
    expect(alertsToFire([rule()], forecasts, now)).toEqual([]);
  });
});

describe('runnerSlot (checks at 06, 13 and 19 h Tunis time)', () => {
  it('skips at 08:00 and runs once at 13:00', () => {
    expect(runnerSlot(new Date('2026-12-02T07:00:00Z'), null)).toBeNull(); // 08:00 Tunis
    const slot = runnerSlot(new Date('2026-12-02T12:10:00Z'), null); // 13:10 Tunis
    expect(slot).toBe('2026-12-02T13');
    expect(runnerSlot(new Date('2026-12-02T12:40:00Z'), slot)).toBeNull();
  });

  it('tunisClock gives the Tunis wall time', () => {
    expect(tunisClock('2026-12-03T05:00:00Z')).toBe('06:00');
  });
});

describe('alertableHours: only hours safe in every way the app can check', () => {
  const h = (extra: Partial<Hour> = {}): Hour => ({
    time: '2026-12-03T05:00:00.000Z', windKmh: 10, gustKmh: 20, windFromDeg: 0, cloudPct: 0, pressureHpa: 1015, weatherCode: 0,
    hsM: 0.5, periodS: 5, peakPeriodS: 6, sstC: 18, currentKmh: 0, seaLevelM: 0, ...extra,
  });
  const rated: RatedHour[] = [{ time: '2026-12-03T05:00:00.000Z', percentile: 0.9, stars: 5, dangerous: false, contributions: {} }];

  it('unknown wave height counts as dangerous on rocks and piers, not on a beach', () => {
    expect(alertableHours([h({ hsM: null })], rated, null, 'pier')[0].dangerous).toBe(true);
    expect(alertableHours([h({ hsM: null })], rated, null, 'beach')[0].dangerous).toBe(false);
  });

  it('an hour where 10 % or more of the ensemble is dangerous is never announced (14 §5.3)', () => {
    const members = Array.from({ length: 10 }, (_, i) => [h({ gustKmh: i === 0 ? 60 : 20 })]);
    expect(alertableHours([h()], rated, members, 'beach')[0].dangerous).toBe(true);
    expect(alertableHours([h()], rated, members.slice(1), 'beach')[0].dangerous).toBe(false);
  });

  it('drops hours without stars', () => {
    expect(alertableHours([h()], [{ ...rated[0], stars: null, percentile: null }], null, 'beach')).toEqual([]);
  });
});
