import type { Routes } from '@angular/router';
import { TodayScreen } from './screens/today/today';

// Today is the first screen, so it is in the main bundle; the others load when first opened.
export const routes: Routes = [
  { path: '', redirectTo: 'today', pathMatch: 'full' },
  { path: 'today', component: TodayScreen },
  { path: 'spots', loadComponent: () => import('./screens/spots/spots').then((m) => m.SpotsScreen) },
  { path: 'spots/:id', loadComponent: () => import('./screens/spot-detail/spot-detail').then((m) => m.SpotDetailScreen) },
  { path: 'log', loadComponent: () => import('./screens/log/log').then((m) => m.LogScreen) },
  { path: 'settings', loadComponent: () => import('./screens/settings/settings').then((m) => m.SettingsScreen) },
  // ?lat&lon&species= → component inputs
  { path: 'forecast', loadComponent: () => import('./screens/forecast/forecast').then((m) => m.ForecastScreen) },
];
