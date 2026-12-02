import { lightPeriod, moonFraction, moonOverhead, moonTransits, nearTransit, sunElevationDeg, sunTimes } from './astro.ts';

// Reference values from suncalc 2.1.4 for Tunis (36.8065 N, 10.1815 E), checked 2026-12-02.
const T = { lat: 36.8065, lon: 10.1815 };

describe('astro', () => {
  it('sun times', () => {
    const s = sunTimes(new Date('2026-06-21T12:00:00Z'), T.lat, T.lon);
    expect(Math.abs(s.sunrise.getTime() - Date.parse('2026-06-21T04:00:31Z'))).toBeLessThan(60_000);
    expect(Math.abs(s.sunset.getTime() - Date.parse('2026-06-21T18:41:42Z'))).toBeLessThan(60_000);
  });

  it('sun elevation', () => {
    expect(sunElevationDeg(new Date('2026-06-21T11:00:00Z'), T.lat, T.lon)).toBeCloseTo(75.885, 2);
  });

  it('light periods', () => {
    expect(lightPeriod(new Date('2026-06-21T04:30:00Z'), T.lat, T.lon)).toBe('dawn'); // elevation 4.54°
    expect(lightPeriod(new Date('2026-06-21T11:00:00Z'), T.lat, T.lon)).toBe('day');
    expect(lightPeriod(new Date('2026-06-21T23:00:00Z'), T.lat, T.lon)).toBe('night');
    expect(lightPeriod(new Date('2026-06-21T19:00:00Z'), T.lat, T.lon)).toBe('dusk'); // just after sunset
  });

  it('moon', () => {
    expect(moonFraction(new Date('2026-12-01T00:00:00Z'))).toBeCloseTo(0.5293, 3);
    expect(moonOverhead(new Date('2026-12-01T05:40:00Z'), T.lat, T.lon)).toBe(true); // transit 05:17:48Z
    expect(moonOverhead(new Date('2026-12-01T09:00:00Z'), T.lat, T.lon)).toBe(false);
    expect(moonOverhead(new Date('2026-12-01T18:20:00Z'), T.lat, T.lon)).toBe(true); // lower transit 17:40:38Z
  });

  it('transits computed once for a span give the same answer as moonOverhead', () => {
    const start = new Date('2026-12-01T00:00:00Z');
    const transits = moonTransits(start, new Date('2026-12-04T00:00:00Z'), T.lat, T.lon);
    for (let h = 0; h < 72; h++) {
      const t = new Date(start.getTime() + h * 3_600_000);
      expect(nearTransit(t, transits)).toBe(moonOverhead(t, T.lat, T.lon));
    }
  });
});
