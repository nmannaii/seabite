import { seedStatic, spot, stubOpenMeteo } from '../../testing/seed';
import { bestPercentileByCell, loadRankingData, nearbyRanked } from './ranking';

describe('spot ranking data', () => {
  beforeEach(async () => {
    vi.unstubAllGlobals();
    stubOpenMeteo();
    await seedStatic();
  });

  it('gives a 0–100 percentile for every cell asked that has percentiles', async () => {
    const best = await bestPercentileByCell(['36.85_11.15', '36.95_11.05', 'nowhere'], 0, await loadRankingData());
    expect(Object.keys(best).sort()).toEqual(['36.85_11.15', '36.95_11.05']);
    for (const p of Object.values(best)) expect(p).toBeGreaterThanOrEqual(0), expect(p).toBeLessThanOrEqual(100);
  });

  it('ranks the spots around a centre within the radius', async () => {
    const spots = [spot('a', 36.86, 11.1), spot('b', 36.9, 11.1), spot('far', 37.5, 11.1), spot('mpa', 36.86, 11.11, { restricted: true })];
    const ranked = await nearbyRanked(spots, { lat: 36.85, lon: 11.1 }, 25, 0, await loadRankingData());
    expect(ranked.map((r) => r.spot.id)).toEqual(['a', 'b']);
  });
});
