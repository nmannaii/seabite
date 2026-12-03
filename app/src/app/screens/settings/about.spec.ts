import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';
import { type Lang, applyLanguage, provideI18n } from '../../i18n';
import { AboutScreen } from './about';

async function render(lang: Lang) {
  TestBed.configureTestingModule({ imports: [AboutScreen], providers: [provideI18n(), provideRouter([])] });
  await applyLanguage(lang, TestBed.inject(TranslateService));
  const fixture = TestBed.createComponent(AboutScreen);
  fixture.detectChanges();
  await fixture.whenStable();
  return fixture.nativeElement as HTMLElement;
}

const SOURCES = ['Open-Meteo', 'Copernicus Marine', 'ERA5', 'OpenStreetMap', 'EMODnet', 'GEBCO', 'AquaMaps', 'OBIS', 'MAPAMED', 'Natural Earth'];
const DISCLAIMER: Record<Lang, string> = {
  en: 'Not for navigation',
  fr: 'Pas pour la navigation',
  ar: 'ليس للملاحة',
};

describe('About (attributions)', () => {
  for (const lang of ['en', 'fr', 'ar'] as Lang[]) {
    it(`lists all ten data sources with their licence and the disclaimer (${lang})`, async () => {
      const el = await render(lang);
      const rows = [...el.querySelectorAll('.sources li')].map((li) => li.textContent!);
      for (const source of SOURCES) expect(rows.some((r) => r.includes(source))).toBe(true);
      expect(rows.length).toBe(10);
      expect([...el.querySelectorAll('.sources li .licence')].every((l) => l.textContent!.trim().length > 0)).toBe(true);
      expect(el.textContent).toContain(DISCLAIMER[lang]);
      expect(el.textContent).toContain('MPL-2.0');
    });
  }
});
