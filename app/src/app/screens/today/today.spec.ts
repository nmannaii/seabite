import { TestBed } from '@angular/core/testing';
import { TranslateService } from '@ngx-translate/core';
import { applyLanguage, provideI18n } from '../../i18n';
import { db } from '../../data/db';
import { setSetting } from '../../data/settings';
import { TodayScreen } from './today';
import forecast from '../../data/fixtures/forecast-kelibia.json';
import marine from '../../data/fixtures/marine-kelibia.json';

async function renderToday(): Promise<HTMLElement> {
  TestBed.configureTestingModule({ imports: [TodayScreen], providers: [provideI18n()] });
  await applyLanguage('en', TestBed.inject(TranslateService));
  const fixture = TestBed.createComponent(TodayScreen);
  await fixture.componentInstance.loaded;
  fixture.detectChanges();
  await fixture.whenStable();
  return fixture.nativeElement;
}

function networkDown() {
  vi.stubGlobal('fetch', async () => { throw new TypeError('Failed to fetch'); });
}

describe('Today', () => {
  beforeEach(async () => {
    vi.unstubAllGlobals();
    localStorage.clear();
    await db.forecasts.clear();
    await setSetting('place', 'nabeul'); // no GPS in tests: the saved governorate is used
  });

  it('shows conditions with their source', async () => {
    vi.stubGlobal('fetch', async (url: string) =>
      new Response(JSON.stringify(url.includes('marine-api') ? marine : forecast), { status: 200 }));
    const el = await renderToday();
    expect(el.querySelectorAll('.metric .v').length).toBeGreaterThan(3);
    expect(el.textContent).toContain('Open-Meteo');
    expect(el.textContent).toContain('Sunrise');
  });

  it('shows cached data offline (Review Focus 1)', async () => {
    const hours = (await import('../../data/open-meteo')).fetchConditions;
    vi.stubGlobal('fetch', async (url: string) =>
      new Response(JSON.stringify(url.includes('marine-api') ? marine : forecast), { status: 200 }));
    await hours(36.85, 11.1);
    await db.forecasts.toCollection().modify({ fetchedAt: '2026-12-01T13:20:00Z' });
    networkDown();
    const el = await renderToday();
    expect(el.textContent).toContain('Offline · data from 14:20');
    expect(el.querySelector('.metric .v')).not.toBeNull();
  });

  it('never shows numbers without data', async () => {
    networkDown();
    const el = await renderToday();
    expect(el.querySelector('.metric .v')).toBeNull();
    expect(el.textContent).toContain('Data unavailable');
    expect(el.querySelector('button.retry')).not.toBeNull();
  });
});
