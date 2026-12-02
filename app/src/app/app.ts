import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

// The four bottom-bar destinations (spec 09 §3). Forecast, Stats and Session open from inside these screens.
const DESTINATIONS = [
  { path: '/today', icon: 'partly_cloudy_day', label: 'Today' },
  { path: '/spots', icon: 'location_on', label: 'Spots' },
  { path: '/log', icon: 'set_meal', label: 'Log' },
  { path: '/settings', icon: 'settings', label: 'Settings' },
];

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  protected readonly destinations = DESTINATIONS;
}
