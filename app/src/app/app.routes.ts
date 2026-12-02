import type { Routes } from '@angular/router';
import { TodayScreen } from './screens/today/today';
import { SpotsScreen } from './screens/spots/spots';
import { LogScreen } from './screens/log/log';
import { SettingsScreen } from './screens/settings/settings';

export const routes: Routes = [
  { path: '', redirectTo: 'today', pathMatch: 'full' },
  { path: 'today', component: TodayScreen },
  { path: 'spots', component: SpotsScreen },
  { path: 'log', component: LogScreen },
  { path: 'settings', component: SettingsScreen },
];
