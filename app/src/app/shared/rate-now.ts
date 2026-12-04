// "Fishing now" for a place or a spot: danger over the ensemble, stars with confidence and "why",
// best windows in the next 24 hours (spec 09 S-10 items 2, 4, 5). Used by Today and the spot page.
import type { Cell, PercentilesFile } from '../data/static-data';
import { nearestCell } from '../data/static-data';
import { explain } from '../score/explain';
import type { CovKey, Hour, Place, Species, Structure } from '../score/model';
import { type RatedHour, lastHourPercentile, rateHours } from '../score/rate';
import { type DangerCause, dangerAt, dangerFromMembers, dangerLevel } from '../score/safety';
import { tunisDate } from '../format';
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
  // causes: what the main forecast breaks now ("Gusts 52 km/h"); empty when only ensemble members do.
  danger: { level: 'none' | 'caution' | 'danger'; hit: number; total: number; causes: DangerCause[] };
  stars: { count: number; labelKey: string; confidence: 'high' | 'medium' | 'low'; why: string[] } | null;
  windows: { start: string; end: string; stars: number }[];
  wavesUnknown: boolean; // no wave height now: the wave limit could not be checked
  laterDanger: string | null; // first danger hour later today (Tunis day), for "Dangerous from 15:00"
  nextSafe: string | null; // start of the first 3 hours in a row with neither danger nor caution
  stale: boolean; // forecast older than MAX_FORECAST_AGE_H: no stars, danger still shown
};

// simple-ui §Old data: past this age the card hides stars and best windows.
export const MAX_FORECAST_AGE_H = 12;
export function isStale(fetchedAt: string): boolean {
  return Date.now() - Date.parse(fetchedAt) > MAX_FORECAST_AGE_H * 3600_000;
}

// The first index from `from` that starts 3 unsafe-free hours in a row, or -1 (simple-ui §Safety display:
// next safe window, and a day with no safe 3-hour window is a danger day).
export function safeRunStart(unsafe: boolean[], from = 0): number {
  for (let i = from; i + 3 <= unsafe.length; i++) if (!unsafe[i] && !unsafe[i + 1] && !unsafe[i + 2]) return i;
  return -1;
}

// A day (its hours' danger flags) is a danger day when some hour is in danger and no 3 hours in a row are safe.
export function isDangerDay(dangerous: boolean[]): boolean {
  return dangerous.some(Boolean) && safeRunStart(dangerous) < 0;
}

// simple-ui §Safety display: an hour is in danger when the main forecast breaks a fixed limit, or when
// 30 % or more of the ensemble members do (14 §5.3). The ensemble can never clear a main-forecast hit.
export function hourDanger(hours: Hour[], members: Hour[][] | null, i: number, structure: Structure): 'none' | 'caution' | 'danger' {
  if (dangerAt(hours[i], structure).dangerous) return 'danger';
  return dangerLevel(dangerFromMembers(members ? members.map((m) => m[i]) : [hours[i]], structure));
}


// Index of the forecast hour closest to `t`.
export function hourIndex(hours: Hour[], t: number): number {
  return hours.reduce((best, h, i) => (Math.abs(Date.parse(h.time) - t) < Math.abs(Date.parse(hours[best].time) - t) ? i : best), 0);
}

export function rateNow(
  hours: Hour[],
  fetchedAt: string,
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
  const levels = hours.map((_, i) => hourDanger(hours, members, i, place.structure));
  const danger = {
    level: levels[now],
    ...dangerFromMembers(members ? members.map((m) => m[now]) : [hours[now]], place.structure),
    causes: dangerAt(hours[now], place.structure).causes,
  };
  const today = tunisDate(hours[now].time);
  const later = hours.findIndex((h, i) => i > now && levels[i] === 'danger' && tunisDate(h.time) === today);
  const safe = safeRunStart(levels.map((l) => l !== 'none'), now); // caution also blocks a "calmer" window
  const base = {
    danger,
    wavesUnknown: hours[now].hsM === null,
    laterDanger: later >= 0 ? hours[later].time : null,
    nextSafe: safe >= 0 ? hours[safe].time : null,
    stale: isStale(fetchedAt),
  };
  const noStars = { ...base, stars: null, windows: [] };

  const pct = cell && percentiles?.cells[cell.id];
  if (base.stale || !species?.length || !pct) return noStars;

  const rated = rateHours(hours, place, species, pct, personal);
  const r = rated[now];
  if (r.stars === null) return noStars;

  // Confidence from the spread of the members' percentiles; forced low when sea data is missing (Review Focus 2).
  const memberPercentiles = (members ?? [])
    .map((m) => lastHourPercentile(m.slice(Math.max(0, now - 3), now + 1), place, species, pct))
    .filter((p): p is number => p !== null);
  const seaMissing = hours[now].hsM === null || hours[now].sstC === null;
  const confidence = seaMissing || memberPercentiles.length < 2 ? 'low' : confidenceFrom(memberPercentiles);

  // Best 3-hour windows in the next 24 hours (spec 09 S-10 item 5)
  const next24 = rated
    .map((h, i) => ({ ...h, dangerous: levels[i] === 'danger' }))
    .slice(now, now + 24)
    .filter((h): h is typeof h & { percentile: number } => h.percentile !== null);
  const windows = bestWindows(next24).map((w) => ({ start: w.start, end: w.end, stars: starsFromPercentile(w.percentile) }));

  return {
    ...base,
    stars: { count: r.stars, labelKey: `stars.${r.stars}`, confidence, why: explain(r.contributions) },
    windows,
  };
}


// Every forecast hour rated for a place (strip, week bars, Day detail). `dangerous` follows the one
// simple-ui §Safety display rule (hourDanger; main forecast only without members). Without percentiles
// or species the stars are null.
export function rateAllHours(
  hours: Hour[],
  where: Where,
  species: Species[] | null,
  cells: Cell[] | null,
  percentiles: PercentilesFile | null,
  members: Hour[][] | null = null,
): RatedHour[] {
  const cell = nearestCell(cells ?? [], where.lat, where.lon);
  const place = placeFor(where, cell);
  const pct = cell && percentiles?.cells[cell.id];
  const rated: RatedHour[] = pct && species?.length
    ? rateHours(hours, place, species, pct)
    : hours.map((h) => ({ time: h.time, percentile: null, stars: null, dangerous: false, contributions: {} }));
  return rated.map((r, i) => ({ ...r, dangerous: hourDanger(hours, members, i, place.structure) === 'danger' }));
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
