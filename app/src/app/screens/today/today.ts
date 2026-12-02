import { Component, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatSelectModule } from '@angular/material/select';
import { RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { type Conditions, fetchConditions } from '../../data/open-meteo';
import { GOVERNORATES, type PlaceChoice, getPlace } from '../../data/location';
import { getSetting, setSetting } from '../../data/settings';
import { type WindUnit, formatAge, formatTime, formatWind } from '../../format';
import type { Lang } from '../../i18n';
import { fetchEnsemble } from '../../data/ensemble';
import { loadStatic } from '../../data/static-data';
import { moonFraction, sunTimes } from '../../score/astro';
import { explain } from '../../score/explain';
import type { Hour, Species } from '../../score/model';
import { rateHours } from '../../score/rate';
import { dangerFromMembers, dangerLevel } from '../../score/safety';
import { type PercentileCell, bestWindows, confidenceFrom, starLabelKey, starsFromPercentile } from '../../score/stars';
import { tideSummary } from '../../score/tide';

type Cell = { id: string; lat: number; lon: number; gabes: boolean };
type PercentilesFile = { cells: Record<string, PercentileCell> };

// What the stars card and the danger banner show (spec 09 S-10 items 2, 4, 5).
export type TodayRating = {
  danger: { level: 'none' | 'caution' | 'danger'; hit: number; total: number };
  stars: { count: number; labelKey: string; confidence: 'high' | 'medium' | 'low'; why: string[] } | null;
  windows: { start: string; end: string; stars: number }[];
};

// S-10 Today: place, danger, stars with confidence and "why", best windows, conditions now, tide,
// sun and moon (spec 09 S-10 items 1–7). Species in season and spots nearby come in Task 21.
@Component({
  selector: 'app-today',
  imports: [MatButtonModule, MatSelectModule, RouterLink, TranslatePipe],
  templateUrl: './today.html',
  styleUrl: './today.scss',
})
export class TodayScreen {
  private readonly translate = inject(TranslateService);
  protected readonly governorates = GOVERNORATES;

  protected readonly place = signal<PlaceChoice | null>(null);
  protected readonly conditions = signal<Conditions | null>(null);
  protected readonly state = signal<'loading' | 'pick-place' | 'unavailable' | 'ready'>('loading');
  protected readonly windUnit = signal<WindUnit>('kmh');
  protected readonly rating = signal<TodayRating | null>(null);
  protected readonly showWhy = signal(false);

  // Resolves when the first load is done (tests wait on it).
  readonly loaded = this.load();

  // The forecast hour closest to now.
  protected readonly now = computed(() => {
    const hours = this.conditions()?.hours ?? [];
    const t = Date.now();
    return hours.reduce((best, h) => (Math.abs(Date.parse(h.time) - t) < Math.abs(Date.parse(best.time) - t) ? h : best), hours[0]);
  });

  // 3 h pressure change for the trend arrow (spec 09 S-10 item 3)
  protected readonly pressureTrend = computed(() => {
    const hours = this.conditions()?.hours ?? [];
    const i = hours.indexOf(this.now());
    return i >= 3 ? hours[i].pressureHpa - hours[i - 3].pressureHpa : null;
  });

  // Tide: null = no sea-level data for this place (never a made-up curve, finding F-30)
  protected readonly tide = computed(() => {
    const hours = this.conditions()?.hours ?? [];
    if (hours.length === 0 || hours.some((h) => h.seaLevelM === null)) return null;
    const summary = tideSummary(hours.map((h) => ({ time: h.time, m: h.seaLevelM! })));
    const upcoming = summary.events.filter((e) => Date.parse(e.time) > Date.now()).slice(0, 2);
    return { negligible: summary.negligible, upcoming };
  });

  protected readonly sky = computed(() => {
    const p = this.place();
    if (!p) return null;
    const today = new Date();
    return { ...sunTimes(today, p.lat, p.lon), moonPct: Math.round(moonFraction(today) * 100) };
  });

  protected async load(): Promise<void> {
    this.state.set('loading');
    this.windUnit.set(await getSetting<WindUnit>('windUnit', 'kmh'));
    const place = await getPlace();
    this.place.set(place);
    if (!place) {
      this.state.set('pick-place');
      return;
    }
    const conditions = await fetchConditions(place.lat, place.lon);
    this.conditions.set(conditions);
    if (conditions) {
      const [species, cells, percentiles, members] = await Promise.all([
        loadStatic<Species[]>('species'),
        loadStatic<Cell[]>('cells'),
        loadStatic<PercentilesFile>('percentiles'),
        fetchEnsemble(place.lat, place.lon, conditions.hours),
      ]);
      this.rating.set(rateToday(conditions.hours, place, species, cells, percentiles, members));
    }
    this.state.set(conditions ? 'ready' : 'unavailable');
  }

  protected async choosePlace(id: string) {
    await setSetting('place', id);
    await this.load();
  }

  private get lang(): Lang {
    return (this.translate.getCurrentLang() ?? 'en') as Lang;
  }
  protected time(iso: string) {
    return formatTime(iso, this.lang);
  }
  protected age(iso: string) {
    return formatAge(iso, new Date(), this.lang);
  }
  protected starRow(count: number) {
    return [1, 2, 3, 4, 5].map((n) => n <= count);
  }
  protected wind(kmh: number) {
    return formatWind(kmh, this.windUnit());
  }
}

// Index of the forecast hour closest to `t`.
function hourIndex(hours: Hour[], t: number): number {
  return hours.reduce((best, h, i) => (Math.abs(Date.parse(h.time) - t) < Math.abs(Date.parse(hours[best].time) - t) ? i : best), 0);
}

export function rateToday(
  hours: Hour[],
  where: PlaceChoice,
  species: Species[] | null,
  cells: Cell[] | null,
  percentiles: PercentilesFile | null,
  members: Hour[][] | null,
): TodayRating {
  const now = hourIndex(hours, Date.now());
  // A place that is not a spot has no known shore or structure: the strictest safety limits apply
  // (rocks), while the stars use the shared reference place anyway (Task 8 starPlace).
  const cell = nearestCell(cells ?? [], where.lat, where.lon);
  const place = { lat: where.lat, lon: where.lon, shoreNormalDeg: null, structure: 'rocks' as const, gabes: cell?.gabes ?? false };

  // Danger now: N of M ensemble forecasts; without the ensemble, the single forecast counts as 1 of 1.
  const danger = dangerFromMembers(members ? members.map((m) => m[now]) : [hours[now]], place.structure);
  const level = dangerLevel(danger);

  const pct = cell && percentiles?.cells[cell.id];
  if (!species?.length || !pct) return { danger: { level, ...danger }, stars: null, windows: [] };

  const rated = rateHours(hours, place, species, pct);
  const r = rated[now];
  if (r.stars === null) return { danger: { level, ...danger }, stars: null, windows: [] };

  // Confidence from the spread of the members' percentiles; forced low when sea data is missing (Review Focus 2).
  const memberPercentiles = (members ?? [])
    .map((m) => rateHours(m.slice(Math.max(0, now - 3), now + 1), place, species, pct).at(-1)?.percentile)
    .filter((p): p is number => p !== null && p !== undefined);
  const seaMissing = hours[now].hsM === null || hours[now].sstC === null;
  const confidence = seaMissing || memberPercentiles.length < 2 ? 'low' : confidenceFrom(memberPercentiles);

  // Best 3-hour windows in the next 24 hours (spec 09 S-10 item 5)
  const next24 = rated
    .slice(now, now + 24)
    .filter((h): h is typeof h & { percentile: number } => h.percentile !== null);
  const windows = bestWindows(next24).map((w) => ({ start: w.start, end: w.end, stars: starsFromPercentile(w.percentile) }));

  return {
    danger: { level, ...danger },
    stars: { count: r.stars, labelKey: starLabelKey(r.stars), confidence, why: explain(r.contributions) },
    windows,
  };
}

function nearestCell(cells: Cell[], lat: number, lon: number): Cell | null {
  const d = (c: Cell) => (c.lat - lat) ** 2 + ((c.lon - lon) * Math.cos((lat * Math.PI) / 180)) ** 2;
  return cells.reduce<Cell | null>((best, c) => (!best || d(c) < d(best) ? c : best), null);
}
