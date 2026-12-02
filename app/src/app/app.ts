import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { TranslatePipe } from '@ngx-translate/core';

// The four bottom-bar destinations (spec 09 §3). Forecast, Stats and Session open from inside these screens.
const DESTINATIONS = [
  { path: '/today', icon: 'partly_cloudy_day', label: 'nav.today' },
  { path: '/spots', icon: 'location_on', label: 'nav.spots' },
  { path: '/log', icon: 'set_meal', label: 'nav.log' },
  { path: '/settings', icon: 'settings', label: 'nav.settings' },
];

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, TranslatePipe],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  protected readonly destinations = DESTINATIONS;
  private readonly router = inject(Router);
  // No bottom bar during onboarding: the charter must be accepted first.
  protected readonly onboarding = toSignal(
    this.router.events.pipe(filter((e) => e instanceof NavigationEnd), map((e) => e.urlAfterRedirects.startsWith('/welcome'))),
    { initialValue: this.router.url.startsWith('/welcome') },
  );
}
