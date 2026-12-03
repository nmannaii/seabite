import { BackgroundRunner } from '@capacitor/background-runner';
import { Capacitor } from '@capacitor/core';
import { db } from './db';
import { saveAlert, syncAlertsToRunner } from './alerts';
import { seedStatic, spot } from '../testing/seed';

vi.mock('@capacitor/background-runner', () => ({ BackgroundRunner: { dispatchEvent: vi.fn(async () => undefined) } }));

describe('alert rules', () => {
  beforeEach(async () => {
    await db.alerts.clear();
    vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(true); // the runner exists on Android only
    await seedStatic([spot('a', 36.86, 11.1), spot('b', 36.9, 11.1)]);
  });

  it('syncAlertsToRunner gives the runner every rule with its spot, species and percentiles', async () => {
    await saveAlert({ spotId: 'a', minStars: 4 });
    await saveAlert({ spotId: 'b', minStars: 5 });
    const dispatch = vi.mocked(BackgroundRunner.dispatchEvent);
    dispatch.mockClear();
    await syncAlertsToRunner();
    const { event, details } = dispatch.mock.calls[0][0] as { event: string; details: any };
    expect(event).toBe('syncAlerts');
    const payload = JSON.parse(details.payload);
    expect(payload.rules.map((r: any) => [r.spotId, r.place.lat, r.place.structure, r.cellId, r.name]).sort()).toEqual([
      ['a', 36.86, 'pier', '36.85_11.15', 'Spot a'],
      ['b', 36.9, 'pier', '36.85_11.15', 'Spot b'],
    ]);
    expect(payload.species.length).toBeGreaterThan(0);
    expect(Object.keys(payload.percentiles)).toEqual(['36.85_11.15']);
  });

  it('a saved spot that became a protected area is never sent to the runner', async () => {
    await seedStatic([spot('a', 36.86, 11.1, { restricted: true })]);
    await saveAlert({ spotId: 'a', minStars: 4 });
    const dispatch = vi.mocked(BackgroundRunner.dispatchEvent);
    const { details } = dispatch.mock.calls.at(-1)![0] as unknown as { details: { payload: string } };
    expect(JSON.parse(details.payload).rules).toEqual([]);
  });
});
