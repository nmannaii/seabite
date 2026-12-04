// The data behind the ranked spot list (plan Task 21): each forecast cell's best star percentile of a
// day, then rankSpots (spec 10 §5). Used by the Spots list and by Today's top 3.
import { fetchConditions } from '../../data/open-meteo';
import { type Cell, type PercentilesFile, type Spot, loadStatic } from '../../data/static-data';
import { tunisDate } from '../../format';
import type { Species } from '../../score/model';
import { distanceKm, rankSpots } from '../../score/rank';
import { rateHours } from '../../score/rate';
import { bestWindows } from '../../score/stars';
import { placeFor } from '../../shared/rate-now';

const DAY_MS = 86_400_000;

export type RankingData = { species: Species[] | null; cells: Cell[] | null; percentiles: PercentilesFile | null };

export async function loadRankingData(): Promise<RankingData> {
  const [species, cells, percentiles] = await Promise.all([
    loadStatic<Species[]>('species'),
    loadStatic<Cell[]>('cells'),
    loadStatic<PercentilesFile>('percentiles'),
  ]);
  return { species, cells, percentiles };
}

// dayOffset 0 = today in Tunisia. A day where every window is dangerous counts as 0.
export async function bestPercentileByCell(cellIds: string[], dayOffset: number, data: RankingData): Promise<Record<string, number>> {
  const { species, cells, percentiles } = data;
  const day = tunisDate(new Date(Date.now() + dayOffset * DAY_MS));
  const best: Record<string, number> = {};
  // One forecast per cell, all at once. fetchConditions downloads each one fresh; its stored copy is only a fallback when offline.
  await Promise.all(
    cellIds.map(async (id) => {
      const cell = cells?.find((c) => c.id === id);
      const pct = percentiles?.cells[id];
      if (!cell || !pct || !species?.length) return;
      const hours = (await fetchConditions(cell.lat, cell.lon))?.hours;
      if (!hours) return;
      // Only the chosen day is rated, plus 3 hours before it for the "change over 3 h" covariates.
      const first = hours.findIndex((h) => tunisDate(h.time) === day);
      if (first < 0) return;
      const dayHours = hours.slice(Math.max(0, first - 3)).filter((h, i) => i < 3 + 24);
      const rated = rateHours(dayHours, placeFor(cell, cell), species, pct).filter((h) => tunisDate(h.time) === day);
      const safe = rated.filter((h): h is typeof h & { percentile: number } => h.percentile !== null && !h.dangerous);
      best[id] = bestWindows(safe, 1)[0]?.percentile ?? 0;
    }),
  );
  return best;
}

export async function nearbyRanked(spots: Spot[], centre: { lat: number; lon: number }, radiusKm: number, dayOffset: number, data: RankingData) {
  const near = spots.filter((s) => !s.restricted && distanceKm(centre, s) <= radiusKm);
  const best = await bestPercentileByCell([...new Set(near.map((s) => s.cellId))], dayOffset, data);
  // A cell rated 0 had no safe hour that day (simple-ui §Map: danger spots last and labelled).
  return rankSpots(near, centre, best, radiusKm).map((r) => ({ ...r, danger: best[r.spot.cellId] === 0 }));
}
