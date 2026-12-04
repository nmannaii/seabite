import { Component, type OnInit, computed, inject, input, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { Capacitor } from '@capacitor/core';
import { BackgroundRunner } from '@capacitor/background-runner';
import { alertFor, deleteAlert, saveAlert } from '../../data/alerts';
import { fetchEnsemble } from '../../data/ensemble';
import { personalCoefficients } from '../../data/sessions';
import { correctionMailto, correctionUrl } from '../../data/feedback';
import { type Conditions, fetchConditions } from '../../data/open-meteo';
import { getPlace } from '../../data/location';
import { getSetting } from '../../data/settings';
import { type WindUnit, formatWind } from '../../format';
import { type Cell, type PercentilesFile, type Spot, loadStatic } from '../../data/static-data';
import { type Lang, currentLang } from '../../i18n';
import type { Hour, Species } from '../../score/model';
import type { RatedHour } from '../../score/rate';
import { distanceKm } from '../../score/rank';
import { AnswerCard } from '../../shared/answer-card';
import { HourStrip, type StripHour } from '../../shared/hour-strip';
import { type NowRating, hourDanger, hourIndex, rateAllHours, rateNow } from '../../shared/rate-now';

const COMPASS = ['n', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw'];

// The angle between where the wind comes from and where the shore faces (out to sea, 14 §2.5):
// up to 60° the wind blows onshore, from 120° offshore, in between across. Null without a shore normal.
export function windRelative(windFromDeg: number, shoreNormalDeg: number | null): 'onshore' | 'offshore' | 'cross' | null {
  if (shoreNormalDeg === null) return null;
  const angle = Math.abs(((windFromDeg - shoreNormalDeg + 540) % 360) - 180);
  return angle <= 60 ? 'onshore' : angle >= 120 ? 'offshore' : 'cross';
}

// Spot page (simple-ui §Spot): name and open-data label, the answer card for this spot (its own structure
// and shore direction), Navigate and Start fishing, three tiles, the hour strip, then collapsed rows:
// this week, alert, rules, correction. Route /spots/:id.
@Component({
  selector: 'app-spot-detail',
  imports: [AnswerCard, HourStrip, MatButtonModule, RouterLink, TranslatePipe],
  templateUrl: './spot-detail.html',
  styleUrl: './spot-detail.scss',
})
export class SpotDetailScreen implements OnInit {
  private readonly translate = inject(TranslateService);
  readonly id = input.required<string>(); // from the route

  protected readonly state = signal<'loading' | 'missing' | 'ready'>('loading');
  protected readonly spot = signal<Spot | null>(null);
  protected readonly rating = signal<NowRating | null>(null);
  protected readonly conditions = signal<Conditions | null>(null);
  protected readonly windUnit = signal<WindUnit>('kmh');
  protected readonly distance = signal<number | null>(null); // km from the user's place, when known
  private readonly members = signal<Hour[][] | null>(null);
  private readonly rated = signal<RatedHour[]>([]);

  // The forecast hour closest to now.
  protected readonly now = computed(() => {
    const hours = this.conditions()?.hours ?? [];
    return hours[hourIndex(hours, Date.now())];
  });

  // Next 24 hours, danger by the spot's own structure (simple-ui §Safety display).
  protected readonly strip = computed<StripHour[]>(() => {
    const hours = this.conditions()?.hours ?? [];
    const spot = this.spot();
    const i = hours.indexOf(this.now());
    if (!spot || i < 0) return [];
    return hours.slice(i, i + 24).map((h, k) => ({
      time: h.time, windKmh: h.windKmh, gustKmh: h.gustKmh, hsM: h.hsM,
      stars: this.rated()[i + k]?.stars ?? null,
      danger: hourDanger(hours, this.members(), i + k, spot.structure) === 'danger',
    }));
  });
  protected readonly alertStars = signal(0); // 0 = not saved
  protected readonly alertDenied = signal(false);
  protected readonly native = Capacitor.isNativePlatform(); // alerts are Android-only

  ngOnInit() {
    this.load();
  }

  async load(): Promise<void> {
    const spot = (await loadStatic<Spot[]>('spots'))?.find((s) => s.id === this.id()) ?? null;
    this.spot.set(spot);
    if (!spot) {
      this.state.set('missing');
      return;
    }
    this.alertStars.set((await alertFor(spot.id))?.minStars ?? 0);
    this.windUnit.set(await getSetting<WindUnit>('windUnit', 'kmh'));
    const place = await getPlace();
    this.distance.set(place ? distanceKm(place, spot) : null);
    // Inside a protected area: no stars at all (CLAUDE.md, protected areas always excluded).
    if (!spot.restricted) {
      const conditions = await fetchConditions(spot.lat, spot.lon);
      this.conditions.set(conditions);
      if (conditions) {
        const [species, cells, percentiles, members, personal] = await Promise.all([
          loadStatic<Species[]>('species'),
          loadStatic<Cell[]>('cells'),
          loadStatic<PercentilesFile>('percentiles'),
          fetchEnsemble(spot.lat, spot.lon, conditions.hours),
          personalCoefficients(),
        ]);
        // The saved species choice, as on Today (simple-ui §Today item 1)
        const id = await getSetting<string>('speciesId', '');
        const chosen = id ? (species ?? []).filter((sp) => sp.id === id) : species;
        this.members.set(members);
        this.rated.set(rateAllHours(conditions.hours, spot, chosen, cells, percentiles));
        this.rating.set(rateNow(conditions.hours, conditions.fetchedAt, spot, chosen, cells, percentiles, members, personal));
      }
    }
    this.state.set('ready');
  }

  protected name(spot: Spot) {
    return spot.names[currentLang(this.translate)];
  }

  // The direction the shore faces, as one of 8 compass points.
  protected facing(deg: number) {
    return `dir.${COMPASS[Math.round(deg / 45) % 8]}`;
  }

  protected correction(spot: Spot) {
    return correctionUrl(spot, currentLang(this.translate));
  }
  protected readonly correctionMail = correctionMailto;

  // geo: opens the phone's map app on Android; the PWA opens the spot on OpenStreetMap.
  protected navigateUrl(spot: Spot) {
    return this.native
      ? `geo:${spot.lat},${spot.lon}?q=${spot.lat},${spot.lon}(${encodeURIComponent(this.name(spot))})`
      : `https://www.openstreetmap.org/?mlat=${spot.lat}&mlon=${spot.lon}#map=16/${spot.lat}/${spot.lon}`;
  }

  protected relative(spot: Spot, h: Hour) {
    const r = windRelative(h.windFromDeg, spot.shoreNormalDeg);
    return r ? `spot.wind.${r}` : null;
  }

  protected wind(kmh: number) {
    return formatWind(kmh, this.windUnit());
  }

  // Saved spot with an alert (plan Task 31): 0 removes it.
  // Refused notifications: nothing changes, since the alert could never reach the owner.
  protected async setAlert(spot: Spot, select: HTMLSelectElement) {
    const minStars = Number(select.value);
    this.alertDenied.set(false);
    if (minStars === 0) {
      this.alertStars.set(0);
      return deleteAlert(spot.id);
    }
    if (this.native && (await BackgroundRunner.requestPermissions({ apis: ['notifications'] })).notifications !== 'granted') {
      select.value = String(this.alertStars()); // back to what is saved (the binding does not see a same value)
      this.alertDenied.set(true);
      return;
    }
    this.alertStars.set(minStars);
    await saveAlert({ spotId: spot.id, minStars });
  }
}
