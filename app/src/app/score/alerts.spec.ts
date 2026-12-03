import { describe, expect, it } from 'vitest';
import { type AlertRule, alertsToFire, runnerSlot, tunisClock } from './alerts.ts';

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
