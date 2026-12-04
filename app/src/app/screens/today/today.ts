import { Component, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatSelectModule } from '@angular/material/select';
import { Router, RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { type Conditions, fetchConditions } from '../../data/open-meteo';
import { GOVERNORATES, type PlaceChoice, getPlace } from '../../data/location';
import { getSetting, setSetting } from '../../data/settings';
import { type Session, openSession, personalCoefficients } from '../../data/sessions';
import { type WindUnit, formatAge, formatStamp, formatTime, formatWind } from '../../format';
import { type Lang, currentLang } from '../../i18n';
import { fetchEnsemble } from '../../data/ensemble';
import { type Cell, type PercentilesFile, type Spot, loadStatic } from '../../data/static-data';
import { moonFraction, sunTimes } from '../../score/astro';
import type { Hour, Species } from '../../score/model';
import type { RatedHour } from '../../score/rate';
import { starsFromPercentile } from '../../score/stars';
import { AnswerCard } from '../../shared/answer-card';
import { HourStrip, type StripHour } from '../../shared/hour-strip';
import { type NowRating, hourDanger, hourIndex, inSeasonNow, placeFor, rateAllHours, rateNow } from '../../shared/rate-now';
import { StarsRow } from '../../shared/stars';
import { WeekBars, dayBars } from './week-bars';
import { nearbyRanked } from '../spots/ranking';
import { tideSummary } from '../../score/tide';


// Today, answer first (simple-ui §Today): place and species, data age, answer card, three tiles,
// hour strip, this week, best spots near you, one collapsed tide / sun / moon line.
@Component({
  selector: 'app-today',
  imports: [AnswerCard, HourStrip, MatButtonModule, MatSelectModule, RouterLink, StarsRow, TranslatePipe, WeekBars],
  templateUrl: './today.html',
  styleUrl: './today.scss',
})
export class TodayScreen {
  private readonly translate = inject(TranslateService);
  private readonly router = inject(Router);
  protected readonly governorates = GOVERNORATES;

  protected readonly place = signal<PlaceChoice | null>(null);
  protected readonly conditions = signal<Conditions | null>(null);
  protected readonly state = signal<'loading' | 'pick-place' | 'unavailable' | 'ready'>('loading');
  protected readonly windUnit = signal<WindUnit>('kmh');
  protected readonly rating = signal<NowRating | null>(null);
  protected readonly session = signal<Session | null>(null);
  protected readonly speciesId = signal(''); // '' = any fish
  protected readonly speciesOptions = signal<Species[]>([]); // in season first (simple-ui §Today item 1)
  protected readonly nearby = signal<{ spot: Spot; distanceKm: number; stars: number }[]>([]);
  private readonly members = signal<Hour[][] | null>(null);
  private readonly rated = signal<RatedHour[]>([]);

  // Resolves when the first load is done (tests wait on it).
  readonly loaded = this.load();

  // The forecast hour closest to now.
  protected readonly now = computed(() => {
    const hours = this.conditions()?.hours ?? [];
    return hours[hourIndex(hours, Date.now())];
  });

  // Next 24 hours for the strip; danger by the simple-ui §Safety display rule (rocks: a place is not a spot).
  protected readonly strip = computed<StripHour[]>(() => {
    const hours = this.conditions()?.hours ?? [];
    const i = hours.indexOf(this.now());
    if (i < 0) return [];
    const structure = placeFor(this.place() ?? { lat: 0, lon: 0 }, null).structure;
    return hours.slice(i, i + 24).map((h, k) => ({
      time: h.time, windKmh: h.windKmh, gustKmh: h.gustKmh, hsM: h.hsM,
      stars: this.rated()[i + k]?.stars ?? null,
      danger: hourDanger(hours, this.members(), i + k, structure) === 'danger',
    }));
  });

  protected readonly week = computed(() => dayBars(this.rated()));
  // The chosen governorate's id, or null when the place comes from GPS.
  protected readonly placeId = computed(() => this.place()?.label.match(/^gov\.(.+)$/)?.[1] ?? null);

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
    this.session.set(await openSession());
    const place = await getPlace();
    this.place.set(place);
    if (!place) {
      this.state.set('pick-place');
      return;
    }
    const conditions = await fetchConditions(place.lat, place.lon);
    this.conditions.set(conditions);
    if (conditions) {
      const [species, cells, percentiles, members, spots, personal] = await Promise.all([
        loadStatic<Species[]>('species'),
        loadStatic<Cell[]>('cells'),
        loadStatic<PercentilesFile>('percentiles'),
        fetchEnsemble(place.lat, place.lon, conditions.hours),
        loadStatic<Spot[]>('spots'),
        personalCoefficients(),
      ]);
      // One saved species choice drives the card, strip and week; best spots always use any fish.
      const id = await getSetting<string>('speciesId', '');
      const chosen = id ? (species ?? []).filter((s) => s.id === id) : species;
      this.speciesId.set(id);
      this.members.set(members);
      this.rating.set(rateNow(conditions.hours, conditions.fetchedAt, place, chosen, cells, percentiles, members, personal));
      this.rated.set(rateAllHours(conditions.hours, place, chosen, cells, percentiles));
      const inSeason = inSeasonNow(conditions.hours, place, species, cells, percentiles).map((f) => f.species);
      this.speciesOptions.set([...inSeason, ...(species ?? []).filter((s) => !inSeason.includes(s))]);
      // The 3 best spots within 25 km today
      const ranked = await nearbyRanked(spots ?? [], place, 25, 0, { species, cells, percentiles });
      this.nearby.set(ranked.slice(0, 3).map((r) => ({ ...r, stars: r.percentile > 0 ? starsFromPercentile(r.percentile) : 0 })));
    }
    this.state.set(conditions ? 'ready' : 'unavailable');
  }

  protected async choosePlace(id: string) {
    await setSetting('place', id);
    await this.load();
  }

  protected async chooseSpecies(id: string) {
    await setSetting('speciesId', id);
    await this.load();
  }

  // A week bar opens Day detail for that day.
  protected openDay(day: number) {
    const p = this.place();
    if (p) this.router.navigate(['/forecast'], { queryParams: { lat: p.lat, lon: p.lon, day } });
  }

  protected speciesName(s: Species) {
    return s.names[this.lang];
  }
  protected spotName(s: Spot) {
    return s.names[this.lang];
  }
  protected get lang(): Lang {
    return currentLang(this.translate);
  }
  protected time(iso: string) {
    return formatTime(iso, this.lang);
  }
  protected stamp(iso: string) {
    return formatStamp(iso, new Date(), this.lang);
  }
  protected age(iso: string) {
    return formatAge(iso, new Date(), this.lang);
  }
  protected wind(kmh: number) {
    return formatWind(kmh, this.windUnit());
  }
}
