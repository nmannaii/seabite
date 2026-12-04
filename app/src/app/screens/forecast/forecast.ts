import { Component, type OnInit, computed, inject, input, signal } from '@angular/core';
import { MatSelectModule } from '@angular/material/select';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { type Conditions, fetchConditions } from '../../data/open-meteo';
import { getPlace } from '../../data/location';
import { type Cell, type PercentilesFile, loadStatic, nearestCell } from '../../data/static-data';
import { getSetting, setSetting } from '../../data/settings';
import { type WindUnit, formatStamp, formatTime, tunisDate } from '../../format';
import { type Lang, currentLang } from '../../i18n';
import { moonFraction, sunTimes } from '../../score/astro';
import type { Hour, Place, Species } from '../../score/model';
import { type RatedHour, rateHours } from '../../score/rate';
import { dangerAt } from '../../score/safety';
import { type PercentileCell, bestWindows, starsFromPercentile } from '../../score/stars';
import { AnswerCard } from '../../shared/answer-card';
import { HourStrip, type StripHour } from '../../shared/hour-strip';
import { MAX_FORECAST_AGE_H, type NowRating, placeFor } from '../../shared/rate-now';

type Row = RatedHour & { hour: Hour };
type Day = { key: string; label: string; rows: Row[] };

// Day detail (simple-ui §Day detail): 7 day chips, an answer card for the day, the day's 24 hours as the
// same hour strip as Today, tide / sun / moon collapsed. Route /forecast?lat&lon&day&species.
// Main forecast only (no ensemble request, simple-ui §Constraints): a main-forecast hit is danger.
@Component({
  selector: 'app-forecast',
  imports: [AnswerCard, HourStrip, MatSelectModule, TranslatePipe],
  templateUrl: './forecast.html',
  styleUrl: './forecast.scss',
})
export class ForecastScreen implements OnInit {
  private readonly translate = inject(TranslateService);
  readonly lat = input<string>();
  readonly lon = input<string>();
  readonly day = input<string>('0'); // day index 0–6 from the week bars
  readonly species = input<string>(''); // species id from the link; else the saved choice

  protected readonly speciesList = signal<Species[]>([]);
  protected readonly speciesId = signal('');
  protected readonly conditions = signal<Conditions | null>(null);
  protected readonly selected = signal(0);
  protected readonly state = signal<'loading' | 'unavailable' | 'ready'>('loading');
  protected readonly windUnit = signal<WindUnit>('kmh');
  private readonly pct = signal<PercentileCell | null>(null);
  private readonly place = signal<Place>(placeFor({ lat: 0, lon: 0 }, null));

  // Every hour rated for the chosen species. Not a spot: the strictest safety limits ('rocks').
  // Without percentiles, danger is still shown.
  private readonly rated = computed<Row[]>(() => {
    const hours = this.conditions()?.hours ?? [];
    const chosen = this.speciesList().filter((s) => !this.speciesId() || s.id === this.speciesId());
    const place = this.place();
    const pct = this.pct();
    const rated: RatedHour[] = pct
      ? rateHours(hours, place, chosen, pct)
      : hours.map((h) => ({ time: h.time, percentile: null, stars: null, dangerous: dangerAt(h, place.structure).dangerous, contributions: {} }));
    return rated.map((r, i) => ({ ...r, hour: hours[i] }));
  });

  // Days in Tunisian time, at most 7 (Review Focus 3)
  protected readonly days = computed<Day[]>(() => {
    const byDay = new Map<string, Row[]>();
    for (const r of this.rated()) {
      const key = tunisDate(r.time);
      if (!byDay.has(key)) byDay.set(key, []);
      byDay.get(key)!.push(r);
    }
    return [...byDay.entries()].slice(0, 7).map(([key, rows]) => ({ key, label: this.dayLabel(rows[0].time), rows }));
  });
  protected readonly current = computed(() => this.days()[this.selected()]);

  protected readonly rating = computed(() => {
    const d = this.current();
    if (!d) return null;
    const later = this.days().slice(this.selected() + 1).flatMap((day) => day.rows);
    return dayRating(d.rows, this.conditions()!.fetchedAt, later);
  });
  // The hour the card reads danger values from: the day's first dangerous hour, else its first hour.
  protected readonly cardHour = computed(() => {
    const rows = this.current()?.rows ?? [];
    return (rows.find((r) => r.dangerous) ?? rows[0])?.hour;
  });

  protected readonly strip = computed<StripHour[]>(() =>
    (this.current()?.rows ?? []).map((r) => ({
      time: r.time, stars: r.stars, danger: r.dangerous, windKmh: r.hour.windKmh, gustKmh: r.hour.gustKmh, hsM: r.hour.hsM,
    })),
  );

  protected readonly sky = computed(() => {
    const d = this.current();
    if (!d) return null;
    const date = new Date(d.rows[0].time);
    const p = this.place();
    return { ...sunTimes(date, p.lat, p.lon), moonPct: Math.round(moonFraction(date) * 100) };
  });

  // Inputs from the query string are set by now.
  ngOnInit() {
    this.load();
  }

  // Every hour's stars, for comparing species (tests).
  allStars() {
    return this.rated().map((r) => r.stars);
  }

  async load(): Promise<void> {
    this.selected.set(Math.min(6, Math.max(0, Number(this.day()) || 0)));
    this.speciesId.set(this.species() || (await getSetting<string>('speciesId', '')));
    const given = this.lat() && this.lon() ? { lat: Number(this.lat()), lon: Number(this.lon()) } : await getPlace();
    if (!given) {
      this.state.set('unavailable');
      return;
    }
    const [conditions, species, cells, percentiles] = await Promise.all([
      fetchConditions(given.lat, given.lon),
      loadStatic<Species[]>('species'),
      loadStatic<Cell[]>('cells'),
      loadStatic<PercentilesFile>('percentiles'),
    ]);
    const cell = nearestCell(cells ?? [], given.lat, given.lon);
    this.place.set(placeFor(given, cell));
    this.pct.set((cell && percentiles?.cells[cell.id]) || null);
    this.windUnit.set(await getSetting<WindUnit>('windUnit', 'kmh'));
    this.speciesList.set(species ?? []);
    this.conditions.set(conditions);
    this.state.set(conditions ? 'ready' : 'unavailable');
  }

  // One saved species choice for Today, Day and Spot (simple-ui §Today item 1).
  protected async chooseSpecies(id: string) {
    this.speciesId.set(id);
    await setSetting('speciesId', id);
  }

  protected stamp(iso: string) {
    return formatStamp(iso, new Date(), this.lang);
  }
  private get lang(): Lang {
    return currentLang(this.translate);
  }
  private dayLabel(iso: string) {
    return new Intl.DateTimeFormat(`${this.lang}-TN-u-nu-latn`, { timeZone: 'Africa/Tunis', weekday: 'short', day: 'numeric' }).format(new Date(iso));
  }
  protected speciesName(s: Species) {
    return s.names[this.lang];
  }
  protected time(iso: string) {
    return formatTime(iso, this.lang);
  }
}

// The answer card for a whole day (simple-ui §Safety display): stars from its best safe 3-hour window;
// danger only when the day has no safe 3 hours in a row and some hour is dangerous. `later`: the
// following days' rows, so a danger day can name the next safe window.
export function dayRating(rows: (RatedHour & { hour: Hour })[], fetchedAt: string, later: RatedHour[] = []): NowRating {
  const safeStart = (list: RatedHour[]) =>
    list.findIndex((_, i) => i + 3 <= list.length && list.slice(i, i + 3).every((r) => !r.dangerous));
  const firstDanger = rows.findIndex((r) => r.dangerous);
  const isDanger = firstDanger >= 0 && safeStart(rows) < 0;
  const ahead = [...rows, ...later];
  const next = isDanger ? safeStart(ahead) : -1;
  const stale = Date.now() - Date.parse(fetchedAt) > MAX_FORECAST_AGE_H * 3600_000;
  const windows = stale || isDanger ? [] : bestWindows(rows.filter((r): r is typeof r & { percentile: number } => r.percentile !== null), 2);
  return {
    danger: {
      level: isDanger ? 'danger' : 'none',
      hit: isDanger ? 1 : 0,
      total: 1,
      causes: isDanger ? dangerAt(rows[firstDanger].hour, 'rocks').causes : [],
    },
    stars: windows.length ? { count: starsFromPercentile(windows[0].percentile), labelKey: `stars.${starsFromPercentile(windows[0].percentile)}`, confidence: 'medium', why: [] } : null,
    windows: windows.map((w) => ({ start: w.start, end: w.end, stars: starsFromPercentile(w.percentile) })),
    wavesUnknown: false,
    laterDanger: null,
    nextSafe: next >= 0 ? ahead[next].time : null,
    stale,
  };
}
