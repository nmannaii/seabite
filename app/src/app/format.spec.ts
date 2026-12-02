import { formatAge, formatTime, formatWind } from './format';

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
});
