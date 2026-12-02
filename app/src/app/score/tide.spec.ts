import { tideFlow, tideSummary } from './tide.ts';

// 49 hourly samples of a pure M2 tide (period 12.42 h): highs at t = 3.105 h + k·12.42 h.
const sine = (amp: number) =>
  Array.from({ length: 49 }, (_, h) => ({
    time: new Date(Date.UTC(2026, 0, 1, h)).toISOString(),
    m: amp * Math.sin((2 * Math.PI * h) / 12.42),
  }));

describe('tide', () => {
  it('finds M2 highs and lows', () => {
    const { negligible, events } = tideSummary(sine(0.5));
    expect(negligible).toBe(false);
    const highs = events.filter((e) => e.kind === 'high');
    expect(Math.abs(Date.parse(highs[0].time) - Date.UTC(2026, 0, 1, 3, 6))).toBeLessThan(10 * 60_000); // t = 3.105 h
    expect(highs[0].m).toBeCloseTo(0.5, 2);
    expect(events.filter((e) => e.kind === 'low').length).toBeGreaterThanOrEqual(3);
  });

  it('alternates high and low, at least 4 h apart', () => {
    const { events } = tideSummary(sine(0.5));
    for (let i = 1; i < events.length; i++) {
      expect(events[i].kind).not.toBe(events[i - 1].kind);
      expect(Date.parse(events[i].time) - Date.parse(events[i - 1].time)).toBeGreaterThanOrEqual(4 * 3_600_000);
    }
  });

  it('flags a negligible tide', () => {
    const t = tideSummary(sine(0.04));
    expect(t.negligible).toBe(true);
    expect(t.events).toEqual([]);
  });

  it('flow is 0..1 and low at the turn', () => {
    const f = tideFlow(sine(0.5));
    expect(Math.max(...f.map(Number))).toBeLessThanOrEqual(1);
    expect(f[3]!).toBeLessThan(0.2);
  });

  it('flow is all null for a negligible tide', () => {
    expect(tideFlow(sine(0.04)).every((v) => v === null)).toBe(true);
  });
});
