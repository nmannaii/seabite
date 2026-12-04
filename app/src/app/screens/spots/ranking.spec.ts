import { seedStatic, spot, stubOpenMeteo } from '../../testing/seed';
import { dayHoursByCell, loadRankingData, nearbyRanked } from './ranking';

describe('spot ranking data', () => {
  beforeEach(async () => {
    vi.unstubAllGlobals();
    stubOpenMeteo();
    await seedStatic();
  });

  it("gives the day's rated hours for every cell asked that has percentiles", async () => {
    const byCell = await dayHoursByCell(['36.85_11.15', '36.95_11.05', 'nowhere'], 0, await loadRankingData());
    expect(Object.keys(byCell).sort()).toEqual(['36.85_11.15', '36.95_11.05']);
    for (const rows of Object.values(byCell)) for (const r of rows) expect(r.percentile).toBeGreaterThanOrEqual(0), expect(r.percentile).toBeLessThanOrEqual(100);
  });

  // simple-ui §Map: each spot uses its own structure's limits (waves 1.9 m: rocks and piers, not beaches)
  it('labels danger per spot structure and ranks danger last', async () => {
    vi.unstubAllGlobals();
    stubOpenMeteo({ waveM: 1.9 });
    const spots = [spot('pier', 36.86, 11.1), spot('beach', 36.9, 11.1, { structure: 'beach' })];
    const ranked = await nearbyRanked(spots, { lat: 36.85, lon: 11.1 }, 25, 0, await loadRankingData());
    expect(ranked.map((r) => [r.spot.id, r.danger])).toEqual([['beach', false], ['pier', true]]);
  });

  it('ranks the spots around a centre within the radius', async () => {
    const spots = [spot('a', 36.86, 11.1), spot('b', 36.9, 11.1), spot('far', 37.5, 11.1), spot('mpa', 36.86, 11.11, { restricted: true })];
    const ranked = await nearbyRanked(spots, { lat: 36.85, lon: 11.1 }, 25, 0, await loadRankingData());
    expect(ranked.map((r) => r.spot.id)).toEqual(['a', 'b']);
  });
});
