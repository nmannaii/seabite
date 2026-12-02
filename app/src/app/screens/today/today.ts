import { Component, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatSelectModule } from '@angular/material/select';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { type Conditions, fetchConditions } from '../../data/open-meteo';
import { GOVERNORATES, type PlaceChoice, getPlace } from '../../data/location';
import { getSetting, setSetting } from '../../data/settings';
import { type WindUnit, formatAge, formatTime, formatWind } from '../../format';
import type { Lang } from '../../i18n';
import { moonFraction, sunTimes } from '../../score/astro';
import { tideSummary } from '../../score/tide';

// S-10 Today, v1: place, conditions now, tide, sun and moon (spec 09 S-10 items 1–3, 6, 7).
// Stars, "why" and danger come in Task 16.
@Component({
  selector: 'app-today',
  imports: [MatButtonModule, MatSelectModule, TranslatePipe],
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
  protected wind(kmh: number) {
    return formatWind(kmh, this.windUnit());
  }
}
