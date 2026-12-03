import forecast from './fixtures/forecast-kelibia.json';
import marine from './fixtures/marine-kelibia.json';
import { db } from './db';
import { fetchConditions } from './open-meteo';

// The network is the one thing these tests must fake: fetch answers from the recorded Kélibia fixtures.
function serveFixtures() {
  vi.stubGlobal('fetch', async (url: string) =>
    new Response(JSON.stringify(url.includes('marine-api') ? marine : forecast), { status: 200 }));
}
function networkDown() {
  vi.stubGlobal('fetch', async () => { throw new TypeError('Failed to fetch'); });
}

describe('open-meteo', () => {
  beforeEach(async () => {
    vi.unstubAllGlobals();
    await db.forecasts.clear();
  });

  it('merges forecast and marine into 168 hours', async () => {
    serveFixtures();
    const r = (await fetchConditions(36.85, 11.1))!;
    expect(r.offline).toBe(false);
    expect(r.hours.length).toBe(168);
    expect(r.hours[0].time).toBe('2026-12-02T00:00:00.000Z');
    expect(r.hours[0].hsM).toBe(marine.hourly.wave_height[0]);
    expect(r.hours[0].windKmh).toBe(forecast.hourly.wind_speed_10m[0]);
  });

  it('falls back to the swell peak period when the wave peak period is missing', async () => {
    serveFixtures();
    const r = (await fetchConditions(36.85, 11.1))!;
    const i = marine.hourly.swell_wave_peak_period.findIndex((v) => v !== null);
    expect(marine.hourly.wave_peak_period[i]).toBeNull();
    expect(r.hours[i].peakPeriodS).toBe(marine.hourly.swell_wave_peak_period[i]);
  });

  it('keeps a missing marine value as null, never 0', async () => {
    const holes = structuredClone(marine);
    holes.hourly.sea_surface_temperature[5] = null as unknown as number;
    vi.stubGlobal('fetch', async (url: string) =>
      new Response(JSON.stringify(url.includes('marine-api') ? holes : forecast), { status: 200 }));
    const r = (await fetchConditions(36.85, 11.1))!;
    expect(r.hours[5].sstC).toBeNull();
  });

  it('serves the cached copy when offline (Review Focus 1)', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-03T10:00:00Z')); // inside the fixture's 7 days
    serveFixtures();
    const first = (await fetchConditions(36.85, 11.1))!;
    networkDown();
    const r = (await fetchConditions(36.86, 11.12))!; // same 0.1° cell
    expect(r.offline).toBe(true);
    expect(r.fetchedAt).toBe(first.fetchedAt);
    expect(r.hours.length).toBe(168);
    vi.useRealTimers();
  });

  it('a cached copy whose forecast has fully passed counts as unavailable, never old numbers', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-02T10:00:00Z'));
    serveFixtures();
    await fetchConditions(36.85, 11.1);
    vi.setSystemTime(new Date('2026-12-10T10:00:00Z')); // after the last fixture hour (12-08 23:00)
    networkDown();
    expect(await fetchConditions(36.85, 11.1)).toBeNull();
    vi.useRealTimers();
  });

  it('returns null offline with nothing cached', async () => {
    networkDown();
    expect(await fetchConditions(36.85, 11.1)).toBeNull();
  });

  it('treats an HTTP error like a network failure', async () => {
    vi.stubGlobal('fetch', async () => new Response('{"error":true}', { status: 429 }));
    expect(await fetchConditions(36.85, 11.1)).toBeNull();
  });
});
