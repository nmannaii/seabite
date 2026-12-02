// Tide highs and lows, and tidal flow, from a sea-level series (spec 10 §10, spec 14 §2.3).

export type SeaLevel = { time: string; m: number };
export type TideEvent = { time: string; kind: 'high' | 'low'; m: number };

const HOUR_MS = 3_600_000;
const MIN_PROMINENCE_M = 0.05; // 10 §10 step 3
const MIN_SEPARATION_MS = 4 * HOUR_MS; // 10 §10 step 3
const NEGLIGIBLE_RANGE_M = 0.1; // 10 §10 step 5

function isNegligible(series: SeaLevel[]): boolean {
  const levels = series.map((s) => s.m);
  return Math.max(...levels) - Math.min(...levels) < NEGLIGIBLE_RANGE_M;
}

export function tideSummary(series: SeaLevel[]): { negligible: boolean; events: TideEvent[] } {
  if (isNegligible(series)) return { negligible: true, events: [] };

  // 10 §10 step 2: centred 3-point moving average (the two end samples are kept as they are)
  const smooth = series.map((s, i) =>
    i === 0 || i === series.length - 1 ? s.m : (series[i - 1].m + s.m + series[i + 1].m) / 3,
  );

  const events: TideEvent[] = [];
  for (let i = 1; i < series.length - 1; i++) {
    const isHigh = smooth[i] > smooth[i - 1] && smooth[i] >= smooth[i + 1];
    const isLow = smooth[i] < smooth[i - 1] && smooth[i] <= smooth[i + 1];
    if (!isHigh && !isLow) continue;

    const event = refine(series, i, isHigh ? 'high' : 'low');
    const last = events[events.length - 1];
    if (!last) {
      events.push(event);
    } else if (last.kind === event.kind) {
      // two highs (or lows) in a row: keep the more extreme one
      const moreExtreme = event.kind === 'high' ? event.m > last.m : event.m < last.m;
      if (moreExtreme) events[events.length - 1] = event;
    } else if (
      Math.abs(event.m - last.m) >= MIN_PROMINENCE_M &&
      Date.parse(event.time) - Date.parse(last.time) >= MIN_SEPARATION_MS
    ) {
      events.push(event);
    }
  }
  return { negligible: false, events };
}

// 10 §10 step 4: a parabola through the 3 raw samples around the extreme gives its time and height.
function refine(series: SeaLevel[], i: number, kind: 'high' | 'low'): TideEvent {
  const [y0, y1, y2] = [series[i - 1].m, series[i].m, series[i + 1].m];
  const curvature = y0 - 2 * y1 + y2;
  const offset = curvature === 0 ? 0 : (y0 - y2) / (2 * curvature); // in samples, between −1 and 1
  const stepMs = Date.parse(series[i + 1].time) - Date.parse(series[i].time);
  return {
    time: new Date(Date.parse(series[i].time) + offset * stepMs).toISOString(),
    kind,
    m: y1 - ((y0 - y2) * offset) / 4,
  };
}

// 14 §2.3: tidal stream ∝ |dη/dt|, scaled by its 90th percentile and capped at 1
// (0 at slack water, about 1 at peak flow). All null when the tide is negligible.
export function tideFlow(series: SeaLevel[]): (number | null)[] {
  if (isNegligible(series)) return series.map(() => null);

  const rate = series.map((_, i) => {
    const a = series[Math.max(0, i - 1)];
    const b = series[Math.min(series.length - 1, i + 1)];
    return Math.abs(b.m - a.m) / ((Date.parse(b.time) - Date.parse(a.time)) / HOUR_MS); // m per hour
  });
  const p90 = percentile(rate, 0.9);
  return rate.map((r) => (p90 === 0 ? 0 : Math.min(1, r / p90)));
}

// Linear-interpolation percentile, q in 0…1.
function percentile(values: number[], q: number): number {
  const sorted = [...values].sort((a, b) => a - b);
  const pos = q * (sorted.length - 1);
  const lo = Math.floor(pos);
  const hi = Math.min(lo + 1, sorted.length - 1);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
}
