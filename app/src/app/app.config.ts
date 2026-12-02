import {
  type ApplicationConfig,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
  isDevMode,
} from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';
import { routes } from './app.routes';
import {
  type Lang,
  type Theme,
  applyLanguage,
  applyTheme,
  deviceLangOr,
  provideI18n,
} from './i18n';
import { getSetting } from './data/settings';
import { provideServiceWorker } from '@angular/service-worker';
import { Capacitor } from '@capacitor/core';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withComponentInputBinding()),
    provideI18n(),
    // Restore the saved language and theme before the first screen is drawn.
    provideAppInitializer(async () => {
      const translate = inject(TranslateService);
      const [lang, theme] = await Promise.all([
        getSetting<Lang>('lang', deviceLangOr('en')),
        getSetting<Theme>('theme', 'system'),
      ]);
      applyTheme(theme);
      await applyLanguage(lang, translate);
      // In the background, loaded on demand: the first screen does not wait for it (or for JSZip).
      void import('./data/drive').then((m) => m.dailyDriveBackup());
      // Give the alerts runner fresh spots, percentiles and language (Task 31).
      void import('./data/alerts').then((m) => m.syncAlertsToRunner());
    }),
    // PWA only (plan Task 33): offline app shell. The Android app already has its files on the phone.
    provideServiceWorker('ngsw-worker.js', {
      enabled: !isDevMode() && !Capacitor.isNativePlatform(),
      registrationStrategy: 'registerWhenStable:30000',
    }),
  ],
};
