// Spot ranking (spec 10 §5 step 3): rank = staticScore^0.5 · dyn · exp(−distance / 15 km),
// with dyn = the spot's best star percentile of the chosen day / 100.
import type { Spot } from '../data/static-data.ts';

type Point = { lat: number; lon: number };

export function distanceKm(a: Point, b: Point): number {
  // haversine, Earth radius 6371 km
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLon = (b.lon - a.lon) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

// Spots inside a protected area or beyond the radius are never ranked; a cell with no percentile
// counts as 0 (ranks last). Best first; equal scores: nearest first.
export function rankSpots(
  spots: Spot[],
  centre: Point,
  percentileOf: (spot: Spot) => number, // the spot's best star percentile of the day, 0 when none
  radiusKm: number,
): { spot: Spot; distanceKm: number; percentile: number; score: number }[] {
  return spots
    .filter((spot) => !spot.restricted)
    .map((spot) => {
      const d = distanceKm(centre, spot);
      const percentile = percentileOf(spot);
      return { spot, distanceKm: d, percentile, score: Math.sqrt(spot.staticScore) * (percentile / 100) * Math.exp(-d / 15) };
    })
    .filter((r) => r.distanceKm <= radiusKm)
    .sort((a, b) => b.score - a.score || a.distanceKm - b.distanceKm);
}
