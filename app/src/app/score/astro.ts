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
export function moonOverhead(time: Date, lat: number, lon: number): boolean {
  return nearTransit(time, moonTransits(time, time, lat, lon));
}

// Every upper and lower moon transit (ms) from the day before `start` to the day after `end`.
// Computing them once for a whole series is much faster than once per hour (the percentile job needs it).
export function moonTransits(start: Date, end: Date, lat: number, lon: number): number[] {
  const transits: number[] = [];
  for (let t = start.getTime() - DAY_MS; t <= end.getTime() + DAY_MS; t += DAY_MS) {
    const m = getMoonTimes(new Date(t), lat, lon);
    for (const transit of [m.transit, m.lowerTransit]) if (transit) transits.push(transit.getTime());
  }
  return transits.sort((a, b) => a - b);
}

// `transits` sorted ascending (as moonTransits returns them): binary search for the closest one.
export function nearTransit(time: Date, transits: number[]): boolean {
  const t = time.getTime();
  let lo = 0;
  let hi = transits.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (transits[mid] < t) lo = mid + 1;
    else hi = mid;
  }
  // transits[lo] is the first one at or after t; transits[lo - 1] the last one before it
  return [transits[lo - 1], transits[lo]].some((x) => x !== undefined && Math.abs(x - t) <= HOUR_MS);
}
