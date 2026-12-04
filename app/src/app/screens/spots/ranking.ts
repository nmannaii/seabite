// The data behind the ranked spot list (plan Task 21): each forecast cell's hours of a day, each spot's
// best safe window with its own structure, then rankSpots (spec 10 §5). Used by the Spots list and by Today's top 3.
import { fetchConditions } from '../../data/open-meteo';
import { type Cell, type PercentilesFile, type Spot, loadStatic } from '../../data/static-data';
import { tunisDate } from '../../format';
import type { Hour, Species, Structure } from '../../score/model';
import { distanceKm, rankSpots } from '../../score/rank';
import { rateHours } from '../../score/rate';
import { bestWindows } from '../../score/stars';
import { isDangerDay, placeFor } from '../../shared/rate-now';
import { dangerAt } from '../../score/safety';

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

// The chosen day's hours for each cell (dayOffset 0 = today in Tunisia), stars rated once per cell.
// One forecast per cell, all at once. fetchConditions downloads each one fresh; its stored copy is only a fallback when offline.
export async function dayHoursByCell(cellIds: string[], dayOffset: number, data: RankingData): Promise<Record<string, DayHour[]>> {
  const { species, cells, percentiles } = data;
  const day = tunisDate(new Date(Date.now() + dayOffset * DAY_MS));
  const byCell: Record<string, DayHour[]> = {};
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
      byCell[id] = rateHours(dayHours, placeFor(cell, cell), species, pct)
        .map((r, i) => ({ time: r.time, percentile: r.percentile, hour: dayHours[i] }))
        .filter((r) => tunisDate(r.time) === day);
    }),
  );
  return byCell;
}

type DayHour = { time: string; percentile: number | null; hour: Hour };

// A spot's day with its own structure's limits (simple-ui §Map): danger when no safe 3-hour window,
// else the best safe window's percentile. Null when its cell has no stars.
function spotDay(rows: DayHour[] | undefined, structure: Structure): { percentile: number; danger: boolean } | null {
  if (!rows) return null;
  const rated = rows.map((r) => ({ time: r.time, percentile: r.percentile ?? 0, dangerous: dangerAt(r.hour, structure).dangerous }));
  const danger = isDangerDay(rated.map((r) => r.dangerous));
  return { percentile: danger ? 0 : (bestWindows(rated, 1)[0]?.percentile ?? 0), danger };
}

export async function nearbyRanked(spots: Spot[], centre: { lat: number; lon: number }, radiusKm: number, dayOffset: number, data: RankingData) {
  const near = spots.filter((s) => !s.restricted && distanceKm(centre, s) <= radiusKm);
  const byCell = await dayHoursByCell([...new Set(near.map((s) => s.cellId))], dayOffset, data);
  const days = new Map(near.map((s) => [s, spotDay(byCell[s.cellId], s.structure)]));
  // Danger spots rank last (percentile 0) and are labelled.
  return rankSpots(near, centre, (s) => days.get(s)?.percentile ?? 0, radiusKm).map((r) => ({ ...r, danger: days.get(r.spot)?.danger ?? false }));
}
