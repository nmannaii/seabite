import { type Provider } from '@angular/core';
import { type TranslateLoader, TranslateService, provideTranslateLoader, provideTranslateService } from '@ngx-translate/core';
import { firstValueFrom, of } from 'rxjs';
import en from '../i18n/en.json';
import fr from '../i18n/fr.json';
import ar from '../i18n/ar.json';

// English, French and Arabic only — no Tunisian Derja (CLAUDE.md).
// The catalogs are bundled with the app, not fetched: the app must work offline from the first start.
const CATALOGS = { en, fr, ar };
export type Lang = keyof typeof CATALOGS;
export const LANGS = Object.keys(CATALOGS) as Lang[];

export const THEMES = ['system', 'light', 'dark'] as const;
export type Theme = (typeof THEMES)[number];

class BundledLoader implements TranslateLoader {
  getTranslation(lang: string) {
    return of(CATALOGS[lang as Lang] ?? en);
  }
}

export function provideI18n(): Provider[] {
  return provideTranslateService({ loader: provideTranslateLoader(BundledLoader), fallbackLang: 'en' });
}

// Sets the UI language, <html lang> and <html dir> (Arabic is right-to-left). Saving the choice is the caller's job.
export async function applyLanguage(lang: Lang, translate: TranslateService): Promise<void> {
  await firstValueFrom(translate.use(lang));
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
}

// The phone's language when we have it, else the fallback.
export function deviceLangOr(fallback: Lang): Lang {
  const prefix = (navigator.language || '').slice(0, 2) as Lang;
  return LANGS.includes(prefix) ? prefix : fallback;
}

// design/theme.css: class "dark" forces dark, class "light" forces light, no class follows the system.
export function applyTheme(theme: Theme): void {
  document.documentElement.classList.toggle('dark', theme === 'dark');
  document.documentElement.classList.toggle('light', theme === 'light');
}

// The theme currently applied, read back from <html>.
// The language the app shows now (set at startup and in Settings).
export function currentLang(translate: TranslateService): Lang {
  return (translate.getCurrentLang() ?? 'en') as Lang;
}

export function currentTheme(): Theme {
  const classes = document.documentElement.classList;
  return classes.contains('dark') ? 'dark' : classes.contains('light') ? 'light' : 'system';
}
