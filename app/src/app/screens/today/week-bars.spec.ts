import { groupByDay } from './week-bars';

// Saturday 5 December 2026, 09:00 in Tunis
const NOW = Date.parse('2026-12-05T08:00:00Z');
const hours = Array.from({ length: 24 * 10 }, (_, i) => ({ time: new Date(Date.parse('2026-12-02T00:00:00Z') + i * 3600_000).toISOString() }));

describe('groupByDay', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(NOW);
  });
  afterEach(() => vi.useRealTimers());

  // A stored copy can start days ago: the week and Day detail start today (Tunis day), never in the past.
  it('starts today and keeps at most 7 days', () => {
    const days = groupByDay(hours).map(([key]) => key);
    expect(days[0]).toBe('2026-12-05');
    expect(days).toHaveLength(7);
  });

  it('drops a day with fewer than 3 hours (the last hour of a forecast)', () => {
    const short = hours.slice(0, 97); // 5 Dec (Tunis) is indexes 71–94; 6 Dec gets 2 hours, 00:00 and 01:00
    expect(groupByDay(short).map(([key]) => key)).toEqual(['2026-12-05']);
  });
});
