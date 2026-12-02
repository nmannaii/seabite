import { BackgroundRunner } from '@capacitor/background-runner';
import { db } from './db';
import { saveAlert, syncAlertsToRunner } from './alerts';
import { seedStatic, spot } from '../testing/seed';

vi.mock('@capacitor/background-runner', () => ({ BackgroundRunner: { dispatchEvent: vi.fn(async () => undefined) } }));

describe('alert rules', () => {
  beforeEach(async () => {
    await db.alerts.clear();
    await seedStatic([spot('a', 36.86, 11.1), spot('b', 36.9, 11.1)]);
  });

  it('syncAlertsToRunner gives the runner every rule with its spot, species and percentiles', async () => {
    await saveAlert({ spotId: 'a', minStars: 4, days: null });
    await saveAlert({ spotId: 'b', minStars: 5, days: [5, 6] });
    const dispatch = vi.mocked(BackgroundRunner.dispatchEvent);
    dispatch.mockClear();
    await syncAlertsToRunner();
    const { event, details } = dispatch.mock.calls[0][0] as { event: string; details: any };
    expect(event).toBe('syncAlerts');
    const payload = JSON.parse(details.payload);
    expect(payload.rules.map((r: any) => [r.spotId, r.spot.lat, r.spot.structure, r.spot.cellId]).sort()).toEqual([
      ['a', 36.86, 'pier', '36.85_11.15'],
      ['b', 36.9, 'pier', '36.85_11.15'],
    ]);
    expect(payload.species.length).toBeGreaterThan(0);
    expect(Object.keys(payload.percentiles)).toEqual(['36.85_11.15']);
  });
});
