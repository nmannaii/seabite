import { type Provider } from '@angular/core';
import { type TranslateLoader, TranslateService, provideTranslateLoader, provideTranslateService } from '@ngx-translate/core';
import { firstValueFrom, of } from 'rxjs';
import { setSetting } from './data/settings';
import en from '../i18n/en.json';
import fr from '../i18n/fr.json';
import ar from '../i18n/ar.json';

// English, French and Arabic only — no Tunisian Derja (CLAUDE.md).
export type Lang = 'en' | 'fr' | 'ar';
export const LANGS: Lang[] = ['en', 'fr', 'ar'];

export type Theme = 'system' | 'light' | 'dark';

// The catalogs are bundled with the app, not fetched: the app must work offline from the first start.
class BundledLoader implements TranslateLoader {
  getTranslation(lang: string) {
    return of({ en, fr, ar }[lang as Lang] ?? en);
  }
}

export function provideI18n(): Provider[] {
  return provideTranslateService({ loader: provideTranslateLoader(BundledLoader), fallbackLang: 'en' });
}

// Sets the UI language, <html lang> and <html dir> (Arabic is right-to-left) and remembers the choice.
export async function applyLanguage(lang: Lang, translate: TranslateService): Promise<void> {
  await firstValueFrom(translate.use(lang));
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  await setSetting('lang', lang);
}

// The phone's language when we have it, else the fallback.
export function deviceLangOr(fallback: Lang): Lang {
  const prefix = (navigator.language || '').slice(0, 2) as Lang;
  return LANGS.includes(prefix) ? prefix : fallback;
}

// design/theme.css: class "dark" forces dark, class "light" forces light, no class follows the system.
export async function applyTheme(theme: Theme): Promise<void> {
  document.documentElement.classList.toggle('dark', theme === 'dark');
  document.documentElement.classList.toggle('light', theme === 'light');
  await setSetting('theme', theme);
}
