// Sun and moon for the score (spec 14 §2.2 light, §2.7 moon). suncalc 2.x gives angles in degrees.
import { getMoonIllumination, getMoonTimes, getPosition, getTimes } from 'suncalc';

export type LightPeriod = 'night' | 'dawn' | 'day' | 'dusk';

const HOUR_MS = 3_600_000;
const DAY_MS = 24 * HOUR_MS;

export function sunElevationDeg(time: Date, lat: number, lon: number): number {
  return getPosition(time, lat, lon).altitude;
}

// 14 §2.2: night below −12°, twilight from −12° to +6°, day from +6°.
// Twilight before solar noon is dawn, after it is dusk.
export function lightPeriod(time: Date, lat: number, lon: number): LightPeriod {
  const elevation = sunElevationDeg(time, lat, lon);
  if (elevation < -12) return 'night';
  if (elevation >= 6) return 'day';
  return time < getTimes(time, lat, lon).solarNoon ? 'dawn' : 'dusk';
}

// Tunisia has a sunrise and sunset every day, so the times are never null there.
export function sunTimes(day: Date, lat: number, lon: number): { sunrise: Date; sunset: Date } {
  const t = getTimes(day, lat, lon);
  return { sunrise: t.sunrise!, sunset: t.sunset! };
}

// Illuminated fraction, 0 = new moon, 1 = full moon (14 §2.7).
export function moonFraction(time: Date): number {
  return getMoonIllumination(time).fraction;
}

// 14 §2.7: "moon overhead or underfoot" = within ±60 min of the upper or lower transit.
// The neighbouring days are checked too, for transits just across a day boundary.
export function moonOverhead(time: Date, lat: number, lon: number): boolean {
  for (const offset of [-DAY_MS, 0, DAY_MS]) {
    const m = getMoonTimes(new Date(time.getTime() + offset), lat, lon);
    for (const transit of [m.transit, m.lowerTransit]) {
      if (transit && Math.abs(transit.getTime() - time.getTime()) <= HOUR_MS) return true;
    }
  }
  return false;
}
