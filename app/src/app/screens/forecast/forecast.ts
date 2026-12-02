import { Component, type OnInit, computed, inject, input, signal } from '@angular/core';
import { MatChipsModule } from '@angular/material/chips';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { type Conditions, fetchConditions } from '../../data/open-meteo';
import { getPlace } from '../../data/location';
import { type Cell, type PercentilesFile, loadStatic, nearestCell } from '../../data/static-data';
import { getSetting } from '../../data/settings';
import { type WindUnit, formatTime, formatWind } from '../../format';
import type { Lang } from '../../i18n';
import type { Species } from '../../score/model';
import { type RatedHour, rateHours } from '../../score/rate';
import { dangerAt } from '../../score/safety';
import { type PercentileCell, bestWindows, starsFromPercentile } from '../../score/stars';
import { HourChart } from '../../shared/hour-chart';
import { StarsRow } from '../../shared/stars';

type Row = RatedHour & { windKmh: number; hsM: number | null };
const TUNIS_DATE = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Tunis' }); // YYYY-MM-DD

type Day = { key: string; label: string; rows: Row[]; dangerous: boolean; stars: number | null };

// S-11 Forecast, 7 days (spec 09 S-11, mockup spec/mockups/02-forecast.png): a strip of days,
// the chosen day's hourly chart and table, and a species filter.
// Route /forecast?lat&lon&species= (inputs bound from the query string).
@Component({
  selector: 'app-forecast',
  imports: [MatChipsModule, TranslatePipe, HourChart, StarsRow],
  templateUrl: './forecast.html',
  styleUrl: './forecast.scss',
})
export class ForecastScreen implements OnInit {
  private readonly translate = inject(TranslateService);
  readonly lat = input<string>();
  readonly lon = input<string>();
  readonly species = input<string>(''); // species id, '' = any species

  protected readonly speciesList = signal<Species[]>([]);
  protected readonly speciesId = signal('');
  protected readonly conditions = signal<Conditions | null>(null);
  protected readonly selected = signal(0);
  protected readonly state = signal<'loading' | 'unavailable' | 'ready'>('loading');
  protected readonly windUnit = signal<WindUnit>('kmh');
  private readonly pct = signal<PercentileCell | null>(null);
  private readonly place = signal({ lat: 0, lon: 0, gabes: false });

  // Every hour rated for the chosen species. Not a spot: the strictest safety limits ('rocks');
  // the stars use the shared reference place anyway. Without percentiles, danger is still shown.
  protected readonly rated = computed<Row[]>(() => {
    const hours = this.conditions()?.hours ?? [];
    const chosen = this.speciesList().filter((s) => !this.speciesId() || s.id === this.speciesId());
    const place = { ...this.place(), shoreNormalDeg: null, structure: 'rocks' as const };
    const pct = this.pct();
    const rated: RatedHour[] = pct
      ? rateHours(hours, place, chosen, pct)
      : hours.map((h) => ({ time: h.time, percentile: null, stars: null, dangerous: dangerAt(h, place.structure).dangerous, contributions: {} }));
    return rated.map((r, i) => ({ ...r, windKmh: hours[i].windKmh, hsM: hours[i].hsM }));
  });

  // Inputs from the query string are set by now.
  ngOnInit() {
    this.load();
  }

  // Days in Tunisian time, at most 7 (Review Focus 3)
  protected readonly days = computed<Day[]>(() => {
    const byDay = new Map<string, Row[]>();
    for (const r of this.rated()) {
      const key = TUNIS_DATE.format(new Date(r.time));
      if (!byDay.has(key)) byDay.set(key, []);
      byDay.get(key)!.push(r);
    }
    return [...byDay.entries()].slice(0, 7).map(([key, rows]) => {
      const dangerous = rows.some((r) => r.dangerous);
      const best = bestWindows(rows.filter((r): r is Row & { percentile: number } => r.percentile !== null), 1)[0];
      return { key, label: this.dayLabel(rows[0].time), rows, dangerous, stars: best && !dangerous ? starsFromPercentile(best.percentile) : null };
    });
  });
  protected readonly day = computed(() => this.days()[this.selected()]);

  // Every hour's stars, for comparing species (tests) and for the table.
  allStars() {
    return this.rated().map((r) => r.stars);
  }

  async load(): Promise<void> {
    this.speciesId.set(this.species());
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
    this.place.set({ ...given, gabes: cell?.gabes ?? false });
    this.pct.set((cell && percentiles?.cells[cell.id]) || null);
    this.windUnit.set(await getSetting<WindUnit>('windUnit', 'kmh'));
    this.speciesList.set(species ?? []);
    this.conditions.set(conditions);
    this.state.set(conditions ? 'ready' : 'unavailable');
  }

  protected chooseSpecies(id: string) {
    this.speciesId.set(id);
  }

  private get lang(): Lang {
    return (this.translate.getCurrentLang() ?? 'en') as Lang;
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
  protected wind(kmh: number) {
    return formatWind(kmh, this.windUnit());
  }
}
