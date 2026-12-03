import { SPECIES, stubOpenMeteo } from '../app/testing/seed';

// Loads the runner with fake plugin globals and returns its handlers, the key-value store and the notifications.
async function loadRunner() {
  const handlers: Record<string, (resolve: () => void, reject: (e: unknown) => void, args: object) => unknown> = {};
  const kv: Record<string, string> = {};
  const notified: { body: string }[] = [];
  vi.stubGlobal('addEventListener', (event: string, h: (typeof handlers)[string]) => (handlers[event] = h));
  vi.stubGlobal('CapacitorKV', { get: (k: string) => (k in kv ? { value: kv[k] } : null), set: (k: string, v: string) => (kv[k] = v) });
  vi.stubGlobal('CapacitorNotifications', { schedule: (n: { body: string }[]) => notified.push(...n) });
  vi.resetModules(); // run the runner file again with these globals
  await import('./alerts-runner');
  const run = (event: string, args: object = {}) => new Promise<void>((resolve, reject) => handlers[event](resolve, reject, args));
  return { run, kv, notified };
}

const deciles = [0, 0.2, 0.4, 0.6, 0.8, 1, 1.2, 1.4, 1.6, 1.8, 2];
const month = { means: {}, groups: Object.fromEntries(['any'].map((g) => [g, { deciles: deciles.map((d) => d - 100), tempMean: 0 }])) };
const synced = {
  lang: 'en',
  rules: [{ spotId: 'a', minStars: 1, name: 'Spot a', cellId: '36.85_11.15', place: { lat: 36.86, lon: 11.1, structure: 'beach', shoreNormalDeg: 90, gabes: false } }],
  species: SPECIES,
  percentiles: { '36.85_11.15': Object.fromEntries(Array.from({ length: 12 }, (_, m) => [String(m + 1), month])) },
};

describe('alerts runner (background context)', () => {
  afterEach(() => vi.useRealTimers());

  it('at 13:00 Tunis notifies once for a saved spot, and does nothing more in the same slot', async () => {
    stubOpenMeteo();
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-02T12:05:00Z')); // 13:05 Tunis
    const { run, kv, notified } = await loadRunner();
    await run('syncAlerts', { payload: JSON.stringify(synced) });
    await run('checkAlerts');
    expect(notified.length).toBe(1);
    expect(notified[0].body).toMatch(/^Spot a: \d stars from \d\d:00$/);
    expect(JSON.parse(kv['fired'])).toHaveProperty('a');
    await run('checkAlerts');
    expect(notified.length).toBe(1);
  });

  it('at 08:00 Tunis does not fetch anything', async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-02T07:00:00Z'));
    const { run, notified } = await loadRunner();
    await run('syncAlerts', { payload: JSON.stringify(synced) });
    await run('checkAlerts');
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(notified).toEqual([]);
  });
});
