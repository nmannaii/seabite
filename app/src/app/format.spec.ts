import { formatAge, formatStamp, formatTime, formatWind, fromTunisInput, toTunisInput } from './format';

describe('format', () => {
  it('uses Tunis time whatever the device zone (Review Focus 3)', () => {
    expect(formatTime('2026-06-21T04:00:00Z', 'en')).toBe('05:00');
    expect(formatTime('2026-12-01T13:20:00Z', 'ar')).toBe('14:20'); // Western digits in Arabic too
  });

  it('converts wind units', () => {
    expect(formatWind(18.52, 'kn')).toBe('10 kn');
    expect(formatWind(18.52, 'kmh')).toBe('19 km/h');
  });

  it('says how old the data is', () => {
    const now = new Date('2026-12-01T13:32:00Z');
    expect(formatAge('2026-12-01T13:20:00Z', now, 'fr')).toMatch(/^il y a 12\smin$/); // Intl puts a no-break space
    expect(formatAge('2026-12-01T10:20:00Z', now, 'en')).toContain('3');
  });

  it('stamps cached data with the date when it is not from today (Tunis day)', () => {
    const now = new Date('2026-12-03T10:00:00Z');
    expect(formatStamp('2026-12-03T08:00:00Z', now, 'en')).toBe('09:00');
    expect(formatStamp('2026-11-30T13:00:00Z', now, 'en')).toContain('30');
  });

  it('date-time inputs are in Tunis time whatever the phone zone (Review Focus 3)', () => {
    expect(toTunisInput('2026-07-01T05:00:00.000Z')).toBe('2026-07-01T06:00');
    expect(fromTunisInput('2026-07-01T06:00')).toBe('2026-07-01T05:00:00.000Z');
  });
});
