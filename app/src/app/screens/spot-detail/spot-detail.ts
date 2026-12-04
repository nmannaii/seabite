import { Component, type OnInit, inject, input, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { Capacitor } from '@capacitor/core';
import { BackgroundRunner } from '@capacitor/background-runner';
import { alertFor, deleteAlert, saveAlert } from '../../data/alerts';
import { fetchEnsemble } from '../../data/ensemble';
import { personalCoefficients } from '../../data/sessions';
import { correctionMailto, correctionUrl } from '../../data/feedback';
import { fetchConditions } from '../../data/open-meteo';
import { type Cell, type PercentilesFile, type Spot, loadStatic } from '../../data/static-data';
import { type Lang, currentLang } from '../../i18n';
import type { Species } from '../../score/model';
import { NowRatingCard } from '../../shared/now-rating';
import { type NowRating, rateNow } from '../../shared/rate-now';
import { ForecastScreen } from '../forecast/forecast';

const COMPASS = ['n', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw'];

// S-21 Spot page (plan Task 21): name, open-data label, fishing now at this spot (its real structure
// and shore direction), 7-day forecast, depth, orientation, rules and Navigate. Route /spots/:id.
@Component({
  selector: 'app-spot-detail',
  imports: [ForecastScreen, MatButtonModule, NowRatingCard, RouterLink, TranslatePipe],
  templateUrl: './spot-detail.html',
  styleUrl: './spot-detail.scss',
})
export class SpotDetailScreen implements OnInit {
  private readonly translate = inject(TranslateService);
  readonly id = input.required<string>(); // from the route

  protected readonly state = signal<'loading' | 'missing' | 'ready'>('loading');
  protected readonly spot = signal<Spot | null>(null);
  protected readonly rating = signal<NowRating | null>(null);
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
    // Inside a protected area: no stars at all (CLAUDE.md, protected areas always excluded).
    if (!spot.restricted) {
      const conditions = await fetchConditions(spot.lat, spot.lon);
      if (conditions) {
        const [species, cells, percentiles, members, personal] = await Promise.all([
          loadStatic<Species[]>('species'),
          loadStatic<Cell[]>('cells'),
          loadStatic<PercentilesFile>('percentiles'),
          fetchEnsemble(spot.lat, spot.lon, conditions.hours),
          personalCoefficients(),
        ]);
        this.rating.set(rateNow(conditions.hours, conditions.fetchedAt, spot, species, cells, percentiles, members, personal));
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

  // geo: opens the phone's map app (Android) at the spot.
  protected navigateUrl(spot: Spot) {
    return `geo:${spot.lat},${spot.lon}?q=${spot.lat},${spot.lon}(${encodeURIComponent(this.name(spot))})`;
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
