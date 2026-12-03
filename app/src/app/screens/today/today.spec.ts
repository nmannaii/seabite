import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';
import { applyLanguage, provideI18n } from '../../i18n';
import { db } from '../../data/db';
import { setSetting } from '../../data/settings';
import { TodayScreen } from './today';
import forecast from '../../data/fixtures/forecast-kelibia.json';
import marine from '../../data/fixtures/marine-kelibia.json';

async function renderToday(): Promise<HTMLElement> {
  TestBed.configureTestingModule({ imports: [TodayScreen], providers: [provideI18n(), provideRouter([])] });
  await applyLanguage('en', TestBed.inject(TranslateService));
  const fixture = TestBed.createComponent(TodayScreen);
  await fixture.componentInstance.loaded;
  fixture.detectChanges();
  await fixture.whenStable();
  return fixture.nativeElement;
}

// 10 ensemble members built from the deterministic fixture; the first `windy` get 60 km/h gusts.
function ensemble(windy: number) {
  const hourly: Record<string, unknown[]> = { time: forecast.hourly.time };
  for (let m = 0; m < 10; m++) {
    const suffix = m === 0 ? '' : `_member${String(m).padStart(2, '0')}`;
    hourly['wind_speed_10m' + suffix] = forecast.hourly.wind_speed_10m;
    hourly['wind_direction_10m' + suffix] = forecast.hourly.wind_direction_10m;
    hourly['wind_gusts_10m' + suffix] = forecast.hourly.wind_gusts_10m.map((g) => (m < windy ? 60 : Math.min(g, 40)));
    hourly['cloud_cover' + suffix] = forecast.hourly.cloud_cover;
    hourly['pressure_msl' + suffix] = forecast.hourly.pressure_msl;
  }
  return { hourly };
}

// Serves forecast, marine and ensemble; GitHub Pages is unreachable, so static data comes from the cache.
function serve(opts: { windy: number; marine?: unknown }) {
  vi.stubGlobal('fetch', async (url: string) => {
    if (url.includes('ensemble-api')) return new Response(JSON.stringify(ensemble(opts.windy)));
    if (url.includes('marine-api')) return new Response(JSON.stringify(opts.marine ?? marine));
    if (url.includes('api.open-meteo.com')) return new Response(JSON.stringify(forecast));
    return new Response('not found', { status: 404 });
  });
}

const deciles = [0, 0.2, 0.4, 0.6, 0.8, 1, 1.2, 1.4, 1.6, 1.8, 2];
const zeroMeans = Object.fromEntries(['temp', 'dawn', 'dusk', 'night', 'cloud', 'tide', 'cur', 'cur2', 'windOn', 'windOff', 'wind2', 'hs', 'hs2', 'moon', 'moonOverhead', 'pressure'].map((k) => [k, 0]));
async function seedStaticData() {
  const bass = { id: 'bass', scientific: 'Dicentrarchus labrax', names: { en: 'Sea bass', fr: 'Loup', ar: 'قاروص' }, group: 'predator',
    temp: { min: 8, prefMin: 12, prefMax: 22, max: 28 }, season: Array(12).fill(1), minSizeCm: null, sizeRef: null, sources: ['t'] };
  const month = { means: zeroMeans, groups: { any: { deciles, tempMean: 0 }, predator: { deciles, tempMean: 0 } } };
  const cell = Object.fromEntries(Array.from({ length: 12 }, (_, m) => [String(m + 1), month]));
  await db.staticFiles.bulkPut([
    { name: 'species', version: 't', data: [bass] },
    { name: 'cells', version: 't', data: [{ id: '36.85_11.15', lat: 36.85, lon: 11.15, gabes: false }] },
    { name: 'percentiles', version: 't', data: { version: 't', cells: { '36.85_11.15': cell } } },
  ]);
}

function networkDown() {
  vi.stubGlobal('fetch', async () => { throw new TypeError('Failed to fetch'); });
}

describe('Today', () => {
  beforeEach(async () => {
    vi.unstubAllGlobals();
    localStorage.clear();
    await db.forecasts.clear();
    await db.staticFiles.clear();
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
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-02T15:00:00Z')); // inside the fixture; same Tunis day as the cache
    const hours = (await import('../../data/open-meteo')).fetchConditions;
    vi.stubGlobal('fetch', async (url: string) =>
      new Response(JSON.stringify(url.includes('marine-api') ? marine : forecast), { status: 200 }));
    await hours(36.85, 11.1);
    await db.forecasts.toCollection().modify({ fetchedAt: '2026-12-02T13:20:00Z' });
    networkDown();
    const el = await renderToday();
    expect(el.textContent).toContain('Offline · data from 14:20');
    expect(el.querySelector('.metric .v')).not.toBeNull();
    vi.useRealTimers();
  });

  it('never shows numbers without data', async () => {
    networkDown();
    const el = await renderToday();
    expect(el.querySelector('.metric .v')).toBeNull();
    expect(el.textContent).toContain('Data unavailable');
    expect(el.querySelector('button.retry')).not.toBeNull();
  });

  it('shows stars, confidence and reasons', async () => {
    await seedStaticData();
    serve({ windy: 0 });
    const el = await renderToday();
    expect(el.querySelector('.stars')).not.toBeNull();
    expect(el.textContent).toContain('Estimate');
    expect(el.textContent).toMatch(/Confidence: (high|medium|low)/);
  });

  it('hides the stars when most forecasts are dangerous', async () => {
    await seedStaticData();
    serve({ windy: 7 });
    const el = await renderToday();
    expect(el.textContent).toContain("Dangerous — don't fish here (7 of 10 forecasts)");
    expect(el.querySelector('.stars')).toBeNull();
  });

  it('confidence is low when the model has no sea data (Review Focus 2)', async () => {
    await seedStaticData();
    const noSea = structuredClone(marine) as any;
    for (const k of Object.keys(noSea.hourly)) if (k !== 'time') noSea.hourly[k] = noSea.hourly[k].map(() => null);
    serve({ windy: 0, marine: noSea });
    const el = await renderToday();
    expect(el.querySelector('.stars')).not.toBeNull();
    expect(el.textContent).toContain('Confidence: low');
  });

  it('says when stars are not available yet', async () => {
    serve({ windy: 0 });
    const el = await renderToday();
    expect(el.querySelector('.stars')).toBeNull();
    expect(el.textContent).toContain('Stars are not available yet');
  });
});

describe('Today: in season and spots nearby (S-10 items 8–9)', () => {
  beforeEach(async () => {
    vi.unstubAllGlobals();
    const { seedStatic, spot, stubOpenMeteo } = await import('../../testing/seed');
    stubOpenMeteo();
    await seedStatic([spot('a', 36.86, 11.1), spot('b', 36.9, 11.1), spot('c', 36.88, 11.1), spot('d', 36.87, 11.1)]);
    await setSetting('place', 'nabeul');
  });

  it('lists the species in season this month, not the others', async () => {
    const el = await renderToday();
    const names = [...el.querySelectorAll('.season li .name')].map((n) => n.textContent?.trim());
    expect(names.sort()).toEqual(['bass (en)', 'bream (en)']);
  });

  it('shows the top 3 spots nearby with links', async () => {
    const el = await renderToday();
    const links = [...el.querySelectorAll('.nearby li a')];
    expect(links.length).toBe(3);
    expect(links[0].getAttribute('href')).toMatch(/^\/spots\//);
  });
});
