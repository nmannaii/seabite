import type { Routes } from '@angular/router';
import { TodayScreen } from './screens/today/today.ts';
import { SpotsScreen } from './screens/spots/spots.ts';
import { LogScreen } from './screens/log/log.ts';
import { SettingsScreen } from './screens/settings/settings.ts';

export const routes: Routes = [
  { path: '', redirectTo: 'today', pathMatch: 'full' },
  { path: 'today', component: TodayScreen },
  { path: 'spots', component: SpotsScreen },
  { path: 'log', component: LogScreen },
  { path: 'settings', component: SettingsScreen },
];
