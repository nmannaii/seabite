import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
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
}
