import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';
import { applyLanguage, provideI18n } from '../../i18n';
import { db } from '../../data/db';
import { getSetting, setSetting } from '../../data/settings';
import { TodayScreen } from './today';
import forecast from '../../data/fixtures/forecast-kelibia.json';
import marine from '../../data/fixtures/marine-kelibia.json';

async function renderFixture() {
  TestBed.configureTestingModule({ imports: [TodayScreen], providers: [provideI18n(), provideRouter([])] });
  await applyLanguage('en', TestBed.inject(TranslateService));
  const fixture = TestBed.createComponent(TodayScreen);
  await fixture.componentInstance.loaded;
  fixture.detectChanges();
  await fixture.whenStable();
  return fixture;
}
async function renderToday(): Promise<HTMLElement> {
  return (await renderFixture()).nativeElement;
}
// Is element a before element b in the page?
const before = (a: Element | null, b: Element | null) => !!a && !!b && !!(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);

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
    await setSetting('speciesId', '');
  });
  afterEach(() => vi.useRealTimers());

  // simple-ui §Today: answer card, three tiles, hour strip, week bars, data age line
  it('opens on the answer, then three tiles, the hour strip and the week', async () => {
    await seedStaticData();
    serve({ windy: 0 });
    const el = await renderToday();
    expect(el.querySelector('app-answer-card')?.textContent).toContain('Fishing now');
    expect(el.querySelectorAll('.tile').length).toBe(3);
    expect(el.querySelector('app-hour-strip')).not.toBeNull();
    expect(el.querySelector('app-week-bars')).not.toBeNull();
    expect(before(el.querySelector('.age'), el.querySelector('app-answer-card'))).toBe(true);
    expect(el.querySelector('.age')?.textContent).toContain('Open-Meteo');
    expect(el.textContent).not.toContain('In season now');
  });

  it('shows cached data offline, the offline line above the card (Review Focus 5)', async () => {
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
    expect(before(el.querySelector('.offline'), el.querySelector('app-answer-card'))).toBe(true);
    expect(el.querySelector('.tile')).not.toBeNull();
  });

  // simple-ui §Old data (Review Focus 2)
  it('hides the stars when the only forecast is older than 12 hours', async () => {
    await seedStaticData();
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-02T15:00:00Z'));
    serve({ windy: 0 });
    await (await import('../../data/open-meteo')).fetchConditions(36.85, 11.1);
    await db.forecasts.toCollection().modify({ fetchedAt: '2026-12-02T01:00:00Z' });
    networkDown();
    const el = await renderToday();
    expect(el.textContent).toContain('No recent forecast');
    expect(el.querySelector('app-answer-card app-stars')).toBeNull();
  });

  it('never shows numbers without data', async () => {
    networkDown();
    const el = await renderToday();
    expect(el.querySelector('.tile')).toBeNull();
    expect(el.textContent).toContain('Data unavailable');
    expect(el.querySelector('button.retry')).not.toBeNull();
  });

  it('shows stars and the best window', async () => {
    await seedStaticData();
    serve({ windy: 0 });
    const el = await renderToday();
    expect(el.querySelector('app-answer-card app-stars')).not.toBeNull();
  });

  it('says "Don\'t fish now" and hides the stars when most forecasts are dangerous', async () => {
    await seedStaticData();
    serve({ windy: 7 });
    const el = await renderToday();
    expect(el.textContent).toContain("Don't fish now");
    expect(el.textContent).toContain('7 of 10 forecasts say dangerous');
    expect(el.querySelector('app-answer-card app-stars')).toBeNull();
  });

  it('says "Low confidence" when the model has no sea data', async () => {
    await seedStaticData();
    const noSea = structuredClone(marine) as any;
    for (const k of Object.keys(noSea.hourly)) if (k !== 'time') noSea.hourly[k] = noSea.hourly[k].map(() => null);
    serve({ windy: 0, marine: noSea });
    const el = await renderToday();
    expect(el.textContent).toContain('Low confidence');
    expect(el.querySelectorAll('.tile')[1].textContent).toContain('–');
  });

  // Review Focus 3
  it('says stars are not ready when the area has no percentiles', async () => {
    serve({ windy: 0 });
    const el = await renderToday();
    expect(el.querySelector('app-answer-card app-stars')).toBeNull();
    expect(el.textContent).toContain('Stars not ready for this area');
  });

  it('hatches a day in the week bars when it has no safe 3-hour window', async () => {
    const stormy = structuredClone(forecast);
    stormy.hourly.wind_gusts_10m = stormy.hourly.wind_gusts_10m.map(() => 60);
    vi.stubGlobal('fetch', async (url: string) =>
      new Response(JSON.stringify(url.includes('marine-api') ? marine : stormy), { status: 200 }));
    const el = await renderToday();
    const bars = el.querySelectorAll('app-week-bars button .bar');
    expect(bars.length).toBeGreaterThan(0);
    expect(bars[0].classList).toContain('score-danger');
  });

  it('remembers the chosen species', async () => {
    await seedStaticData();
    serve({ windy: 0 });
    const fixture = await renderFixture();
    await (fixture.componentInstance as any).chooseSpecies('bass');
    expect(await getSetting('speciesId', '')).toBe('bass');
  });
});

describe('Today: species and spots nearby', () => {
  beforeEach(async () => {
    vi.unstubAllGlobals();
    const { seedStatic, spot, stubOpenMeteo } = await import('../../testing/seed');
    stubOpenMeteo();
    await seedStatic([spot('a', 36.86, 11.1), spot('b', 36.9, 11.1), spot('c', 36.88, 11.1), spot('d', 36.87, 11.1)]);
    await setSetting('place', 'nabeul');
  });

  it('lists species in season first in the species choice', async () => {
    const fixture = await renderFixture();
    const ids = (fixture.componentInstance as any).speciesOptions().map((s: { id: string }) => s.id);
    expect(ids.slice(0, 2).sort()).toEqual(['bass', 'bream']);
    expect(ids).toContain('octopus');
  });

  it('shows the top 3 spots nearby with links, and a link to the map', async () => {
    const el = await renderToday();
    const links = [...el.querySelectorAll('.nearby .spot')];
    expect(links.length).toBe(3);
    expect(links[0].getAttribute('href')).toMatch(/^\/spots\//);
    expect(el.querySelector('.nearby a.map-link')?.getAttribute('href')).toBe('/spots');
  });
});
