import { TestBed } from '@angular/core/testing';
import { TranslateService } from '@ngx-translate/core';
import { applyLanguage, provideI18n } from '../../i18n';
import { db } from '../../data/db';
import { ForecastScreen } from './forecast';
import forecast from '../../data/fixtures/forecast-kelibia.json';
import marine from '../../data/fixtures/marine-kelibia.json';

const deciles = [0, 0.2, 0.4, 0.6, 0.8, 1, 1.2, 1.4, 1.6, 1.8, 2];
const means = Object.fromEntries(['temp', 'dawn', 'dusk', 'night', 'cloud', 'tide', 'cur', 'cur2', 'windOn', 'windOff', 'wind2', 'hs', 'hs2', 'moon', 'moonOverhead', 'pressure'].map((k) => [k, 0]));
const fish = (id: string, group: string, temp: object) => ({
  id, scientific: id, names: { en: id, fr: id, ar: id }, group, temp, season: Array(12).fill(1), minSizeCm: null, sizeRef: null, sources: ['t'],
});
const SPECIES = [
  fish('bass', 'predator', { min: 8, prefMin: 12, prefMax: 22, max: 28 }),
  fish('cuttlefish', 'cephalopod', { min: 12, prefMin: 18, prefMax: 26, max: 30 }),
];

async function render(gustDay3 = false, species = '') {
  const weather = structuredClone(forecast);
  if (gustDay3) weather.hourly.wind_gusts_10m = weather.hourly.wind_gusts_10m.map((g, i) => (i >= 72 && i < 96 ? 60 : Math.min(g, 40)));
  else weather.hourly.wind_gusts_10m = weather.hourly.wind_gusts_10m.map((g) => Math.min(g, 40));
  const calm = structuredClone(marine);
  calm.hourly.wave_height = calm.hourly.wave_height.map((h) => Math.min(h, 1));
  vi.stubGlobal('fetch', async (url: string) =>
    url.includes('marine-api') ? new Response(JSON.stringify(calm))
      : url.includes('api.open-meteo.com') ? new Response(JSON.stringify(weather))
      : new Response('', { status: 404 }));

  TestBed.configureTestingModule({ imports: [ForecastScreen], providers: [provideI18n()] });
  await applyLanguage('en', TestBed.inject(TranslateService));
  const fixture = TestBed.createComponent(ForecastScreen);
  fixture.componentRef.setInput('lat', '36.85');
  fixture.componentRef.setInput('lon', '11.1');
  fixture.componentRef.setInput('species', species);
  await fixture.componentInstance.load();
  fixture.detectChanges();
  await fixture.whenStable();
  return { el: fixture.nativeElement as HTMLElement, fixture };
}

describe('Forecast', () => {
  beforeEach(async () => {
    vi.unstubAllGlobals();
    await db.forecasts.clear();
    const month = { means, groups: { any: { deciles, tempMean: 0 }, predator: { deciles, tempMean: 0 }, cephalopod: { deciles, tempMean: 0 } } };
    await db.staticFiles.bulkPut([
      { name: 'species', version: 't', data: SPECIES },
      { name: 'cells', version: 't', data: [{ id: '36.85_11.15', lat: 36.85, lon: 11.15, gabes: false }] },
      { name: 'percentiles', version: 't', data: { cells: { '36.85_11.15': Object.fromEntries(Array.from({ length: 12 }, (_, m) => [String(m + 1), month])) } } },
    ]);
  });

  it('shows 7 day cards', async () => {
    const { el } = await render();
    expect(el.querySelectorAll('.day').length).toBe(7);
  });

  it('a day with a dangerous hour shows the warning and no stars', async () => {
    const { el } = await render(true);
    const dangerous = [...el.querySelectorAll('.day')].filter((d) => d.querySelector('.warn'));
    expect(dangerous.length).toBeGreaterThanOrEqual(1);
    for (const d of dangerous) expect(d.querySelector('.mini-stars')).toBeNull();
  });

  it('selecting a day shows its 24 hours', async () => {
    const { el, fixture } = await render();
    (el.querySelectorAll('.day')[1] as HTMLElement).click();
    fixture.detectChanges();
    expect(el.querySelectorAll('.hours tbody tr').length).toBe(24);
  });

  it('the species filter changes the stars', async () => {
    const a = (await render(false, 'bass')).fixture.componentInstance;
    TestBed.resetTestingModule();
    const b = (await render(false, 'cuttlefish')).fixture.componentInstance;
    expect(a.allStars()).not.toEqual(b.allStars());
  });

  it('says the numbers are from the offline copy, with their date (Review Focus 1)', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-02T10:00:00Z'));
    await render(); // fills the cache
    await db.forecasts.toCollection().modify({ fetchedAt: '2026-12-01T13:20:00Z' });
    vi.stubGlobal('fetch', async () => { throw new TypeError('Failed to fetch'); });
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ imports: [ForecastScreen], providers: [provideI18n()] });
    await applyLanguage('en', TestBed.inject(TranslateService));
    const fixture = TestBed.createComponent(ForecastScreen);
    fixture.componentRef.setInput('lat', '36.85');
    fixture.componentRef.setInput('lon', '11.1');
    await fixture.componentInstance.load();
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.offline')?.textContent).toContain('Offline · data from');
    expect(el.querySelector('.offline')?.textContent).toContain('1'); // 1 Dec, not only a time
    vi.useRealTimers();
  });
});
