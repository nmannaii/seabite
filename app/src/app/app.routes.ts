import type { Routes } from '@angular/router';
import { onboardedGuard } from './screens/onboarding/first-run';

// Every screen loads when first opened, so the app shell starts fast.
export const routes: Routes = [
  { path: 'welcome', loadComponent: () => import('./screens/onboarding/onboarding').then((m) => m.OnboardingScreen) },
  // First run goes to /welcome (plan Task 32)
  {
    path: '',
    canActivateChild: [onboardedGuard],
    children: [
      { path: '', redirectTo: 'today', pathMatch: 'full' },
      { path: 'today', loadComponent: () => import('./screens/today/today').then((m) => m.TodayScreen) },
      { path: 'spots', loadComponent: () => import('./screens/spots/spots').then((m) => m.SpotsScreen) },
      { path: 'spots/:id', loadComponent: () => import('./screens/spot-detail/spot-detail').then((m) => m.SpotDetailScreen) },
      { path: 'log', loadComponent: () => import('./screens/log/log').then((m) => m.LogScreen) },
      { path: 'log/new', loadComponent: () => import('./screens/log/catch-editor').then((m) => m.CatchEditor) },
      { path: 'log/:id', loadComponent: () => import('./screens/log/catch-editor').then((m) => m.CatchEditor) },
      // ?spot&lat&lon → component inputs (from the spot page)
      { path: 'session', loadComponent: () => import('./screens/session/session').then((m) => m.SessionScreen) },
      { path: 'stats', loadComponent: () => import('./screens/stats/stats').then((m) => m.StatsScreen) },
      { path: 'settings', loadComponent: () => import('./screens/settings/settings').then((m) => m.SettingsScreen) },
      { path: 'about', loadComponent: () => import('./screens/settings/about').then((m) => m.AboutScreen) },
      // ?lat&lon&species= → component inputs
      { path: 'forecast', loadComponent: () => import('./screens/forecast/forecast').then((m) => m.ForecastScreen) },
    ],
  },
];
