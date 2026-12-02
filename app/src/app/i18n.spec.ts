import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';
import { App } from './app';
import { routes } from './app.routes';
import { applyLanguage, provideI18n } from './i18n';
import { getSetting } from './data/settings';

describe('languages', () => {
  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter(routes), provideI18n()],
    }).compileComponents();
  });

  it('switches to Arabic right-to-left', async () => {
    await applyLanguage('ar', TestBed.inject(TranslateService));
    expect(document.documentElement.dir).toBe('rtl');
    expect(document.documentElement.lang).toBe('ar');
    expect(await getSetting('lang', 'en')).toBe('ar');
    const n = document.createElement('span');
    n.className = 'num';
    n.textContent = '18:30';
    document.body.appendChild(n);
    expect(getComputedStyle(n).direction).toBe('ltr'); // Review Focus 4
  });

  it('translates navigation', async () => {
    await applyLanguage('fr', TestBed.inject(TranslateService));
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    fixture.detectChanges();
    const labels = [...fixture.nativeElement.querySelectorAll('nav a .label')].map((a: HTMLElement) => a.textContent!.trim());
    expect(labels).toEqual(["Aujourd'hui", 'Spots', 'Carnet', 'Réglages']);
  });
});
