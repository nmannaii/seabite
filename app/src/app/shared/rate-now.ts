// "Fishing now" for a place or a spot: danger over the ensemble, stars with confidence and "why",
// best windows in the next 24 hours (spec 09 S-10 items 2, 4, 5). Used by Today and the spot page.
import type { Cell, PercentilesFile } from '../data/static-data';
import { nearestCell } from '../data/static-data';
import { explain } from '../score/explain';
import type { CovKey, Hour, Place, Species, Structure } from '../score/model';
import { lastHourPercentile, rateHours } from '../score/rate';
import { dangerFromMembers, dangerLevel } from '../score/safety';
import { bestWindows, confidenceFrom, starsFromPercentile } from '../score/stars';

// A spot knows its structure and shore direction; any other place has neither.
export type Where = { lat: number; lon: number; structure?: Structure; shoreNormalDeg?: number | null };

// The model's Place for a spot or any other point. A place that is not a spot has no known shore or
// structure: the strictest safety limits apply (rocks). The stars use the shared reference place anyway
// (Task 8 starPlace), so this only changes danger and "why".
export function placeFor(where: Where, cell: Cell | null): Place {
  return {
    lat: where.lat,
    lon: where.lon,
    shoreNormalDeg: where.shoreNormalDeg ?? null,
    structure: where.structure ?? 'rocks',
    gabes: cell?.gabes ?? false,
  };
}

// What the stars card and the danger banner show (spec 09 S-10 items 2, 4, 5).
export type NowRating = {
  danger: { level: 'none' | 'caution' | 'danger'; hit: number; total: number };
  stars: { count: number; labelKey: string; confidence: 'high' | 'medium' | 'low'; why: string[] } | null;
  windows: { start: string; end: string; stars: number }[];
  wavesUnknown: boolean; // no wave height now: the wave limit could not be checked
};


// Index of the forecast hour closest to `t`.
export function hourIndex(hours: Hour[], t: number): number {
  return hours.reduce((best, h, i) => (Math.abs(Date.parse(h.time) - t) < Math.abs(Date.parse(hours[best].time) - t) ? i : best), 0);
}

export function rateNow(
  hours: Hour[],
  where: Where,
  species: Species[] | null,
  cells: Cell[] | null,
  percentiles: PercentilesFile | null,
  members: Hour[][] | null,
  personal: Record<CovKey, number> | null = null, // the owner's coefficients: "why" only (Task 28)
): NowRating {
  const now = hourIndex(hours, Date.now());
  const cell = nearestCell(cells ?? [], where.lat, where.lon);
  const place = placeFor(where, cell);

  // Danger now: N of M ensemble forecasts; without the ensemble, the single forecast counts as 1 of 1.
  const danger = dangerFromMembers(members ? members.map((m) => m[now]) : [hours[now]], place.structure);
  const level = dangerLevel(danger);

  const wavesUnknown = hours[now].hsM === null;
  const pct = cell && percentiles?.cells[cell.id];
  if (!species?.length || !pct) return { danger: { level, ...danger }, stars: null, windows: [], wavesUnknown };

  const rated = rateHours(hours, place, species, pct, personal);
  const r = rated[now];
  if (r.stars === null) return { danger: { level, ...danger }, stars: null, windows: [], wavesUnknown };

  // Confidence from the spread of the members' percentiles; forced low when sea data is missing (Review Focus 2).
  const memberPercentiles = (members ?? [])
    .map((m) => lastHourPercentile(m.slice(Math.max(0, now - 3), now + 1), place, species, pct))
    .filter((p): p is number => p !== null);
  const seaMissing = hours[now].hsM === null || hours[now].sstC === null;
  const confidence = seaMissing || memberPercentiles.length < 2 ? 'low' : confidenceFrom(memberPercentiles);

  // Best 3-hour windows in the next 24 hours (spec 09 S-10 item 5)
  const next24 = rated
    .slice(now, now + 24)
    .filter((h): h is typeof h & { percentile: number } => h.percentile !== null);
  const windows = bestWindows(next24).map((w) => ({ start: w.start, end: w.end, stars: starsFromPercentile(w.percentile) }));

  return {
    danger: { level, ...danger },
    stars: { count: r.stars, labelKey: `stars.${r.stars}`, confidence, why: explain(r.contributions) },
    windows,
    wavesUnknown,
  };
}


// S-10 item 8: species in season this month (season ≥ 0.6), best placed first by their star
// percentile now. A species without percentiles is listed last, without stars.
export function inSeasonNow(
  hours: Hour[],
  where: Where,
  species: Species[] | null,
  cells: Cell[] | null,
  percentiles: PercentilesFile | null,
): { species: Species; stars: number | null }[] {
  if (!hours.length || !species?.length) return [];
  const now = hourIndex(hours, Date.now());
  const month = new Date(hours[now].time).getUTCMonth() + 1;
  const cell = nearestCell(cells ?? [], where.lat, where.lon);
  const pct = cell && percentiles?.cells[cell.id];
  const place = placeFor({ lat: where.lat, lon: where.lon }, cell);
  return species
    .filter((s) => s.season[month - 1] >= 0.6)
    .map((s) => {
      const p = pct ? lastHourPercentile(hours.slice(Math.max(0, now - 3), now + 1), place, [s], pct) : null;
      return { species: s, percentile: p };
    })
    .sort((a, b) => (b.percentile ?? -1) - (a.percentile ?? -1))
    .map(({ species, percentile }) => ({ species, stars: percentile === null ? null : starsFromPercentile(percentile) }));
}
