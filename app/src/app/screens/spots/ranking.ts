// The data behind the ranked spot list (plan Task 21): each forecast cell's best star percentile of a
// day, then rankSpots (spec 10 §5). Used by the Spots list and by Today's top 3.
import { fetchConditions } from '../../data/open-meteo';
import { type Cell, type PercentilesFile, type Spot, loadStatic } from '../../data/static-data';
import { tunisDate } from '../../format';
import type { Species } from '../../score/model';
import { distanceKm, rankSpots } from '../../score/rank';
import { rateHours } from '../../score/rate';
import { bestWindows } from '../../score/stars';

const DAY_MS = 86_400_000;

// dayOffset 0 = today in Tunisia. A day where every window is dangerous counts as 0.
export async function bestPercentileByCell(cellIds: string[], dayOffset: number): Promise<Record<string, number>> {
  const [species, cells, percentiles] = await Promise.all([
    loadStatic<Species[]>('species'),
    loadStatic<Cell[]>('cells'),
    loadStatic<PercentilesFile>('percentiles'),
  ]);
  const day = tunisDate(new Date(Date.now() + dayOffset * DAY_MS));
  const best: Record<string, number> = {};
  // One forecast per cell, all at once (each is cached per cell by fetchConditions).
  await Promise.all(
    cellIds.map(async (id) => {
      const cell = cells?.find((c) => c.id === id);
      const pct = percentiles?.cells[id];
      if (!cell || !pct || !species?.length) return;
      const conditions = await fetchConditions(cell.lat, cell.lon);
      if (!conditions) return;
      // Stars of a cell use the shared reference place (Task 8 starPlace); danger at the strictest structure.
      const place = { lat: cell.lat, lon: cell.lon, shoreNormalDeg: null, structure: 'rocks' as const, gabes: cell.gabes };
      const rated = rateHours(conditions.hours, place, species, pct).filter((h) => tunisDate(h.time) === day);
      const safe = rated.filter((h): h is typeof h & { percentile: number } => h.percentile !== null && !h.dangerous);
      best[id] = bestWindows(safe, 1)[0]?.percentile ?? 0;
    }),
  );
  return best;
}

export async function nearbyRanked(spots: Spot[], centre: { lat: number; lon: number }, radiusKm: number, dayOffset: number) {
  const near = spots.filter((s) => !s.restricted && distanceKm(centre, s) <= radiusKm);
  const best = await bestPercentileByCell([...new Set(near.map((s) => s.cellId))], dayOffset);
  return rankSpots(near, centre, best, radiusKm).map((r) => ({ ...r, percentile: best[r.spot.cellId] ?? 0 }));
}
