import { Component, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatSelectModule } from '@angular/material/select';
import { RouterLink } from '@angular/router';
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
import type { Species } from '../../score/model';
import { NowRatingCard } from '../../shared/now-rating';
import { type NowRating, hourIndex, inSeasonNow, rateNow } from '../../shared/rate-now';
import { StarsRow } from '../../shared/stars';
import { nearbyRanked } from '../spots/ranking';
import { tideSummary } from '../../score/tide';


// S-10 Today: place, danger, stars with confidence and "why", best windows, conditions now, tide,
// sun and moon, species in season, spots nearby (spec 09 S-10 items 1–10).
@Component({
  selector: 'app-today',
  imports: [MatButtonModule, MatSelectModule, NowRatingCard, RouterLink, StarsRow, TranslatePipe],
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
  protected readonly rating = signal<NowRating | null>(null);
  protected readonly session = signal<Session | null>(null);
  protected readonly inSeason = signal<{ species: Species; stars: number | null }[]>([]);
  protected readonly nearby = signal<{ spot: Spot; distanceKm: number }[]>([]);

  // Resolves when the first load is done (tests wait on it).
  readonly loaded = this.load();

  // The forecast hour closest to now.
  protected readonly now = computed(() => {
    const hours = this.conditions()?.hours ?? [];
    return hours[hourIndex(hours, Date.now())];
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
      this.rating.set(rateNow(conditions.hours, conditions.fetchedAt, place, species, cells, percentiles, members, personal));
      this.inSeason.set(inSeasonNow(conditions.hours, place, species, cells, percentiles));
      // S-10 item 9: the 3 best spots within 25 km today
      this.nearby.set((await nearbyRanked(spots ?? [], place, 25, 0, { species, cells, percentiles })).slice(0, 3));
    }
    this.state.set(conditions ? 'ready' : 'unavailable');
  }

  protected async choosePlace(id: string) {
    await setSetting('place', id);
    await this.load();
  }

  protected speciesName(s: Species) {
    return s.names[this.lang];
  }
  protected spotName(s: Spot) {
    return s.names[this.lang];
  }
  private get lang(): Lang {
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
