import { db } from './db';
import { addPastSession, listSessions, openSession, personalCoefficients, startSession, stopSession } from './sessions';

describe('fishing sessions', () => {
  beforeEach(async () => {
    await db.sessions.clear();
  });

  it('starts an open session with its cell, and stops it with 0 catches (blank sessions count, 13 §5)', async () => {
    const s = await startSession({ lat: 36.86, lon: 11.1, spotId: 'a' });
    expect(s).toMatchObject({ end: null, cellId: '36.85_11.15', spotId: 'a', catchCount: 0 });
    expect((await openSession())?.id).toBe(s.id);
    await stopSession(s.id, 0);
    const [saved] = await listSessions();
    expect(saved.end).not.toBeNull();
    expect(saved.catchCount).toBe(0);
    expect(await openSession()).toBeNull();
  });

  it('allows only one open session at a time', async () => {
    await startSession({ lat: 36.86, lon: 11.1 });
    await expect(startSession({ lat: 36.9, lon: 11.1 })).rejects.toThrow('session.alreadyOpen');
  });

  it('a past session needs an end after its start, and not in the future', async () => {
    const base = { lat: 36.86, lon: 11.1, spotId: null, group: null, catchCount: 2 };
    await expect(addPastSession({ ...base, start: '2026-11-20T10:00:00.000Z', end: '2026-11-20T09:00:00.000Z' })).rejects.toThrow('session.endBeforeStart');
    await expect(addPastSession({ ...base, start: '2099-01-01T08:00:00.000Z', end: '2099-01-01T10:00:00.000Z' })).rejects.toThrow('session.future');
    await addPastSession({ ...base, start: '2026-11-20T08:00:00.000Z', end: '2026-11-20T10:00:00.000Z' });
    expect((await listSessions())[0]).toMatchObject({ catchCount: 2, cellId: '36.85_11.15' });
  });
});

describe('personal coefficients', () => {
  beforeEach(async () => {
    await db.sessions.clear();
  });

  const closed = async (n: number) => {
    const { COV_KEYS } = await import('../score/model');
    const x = Object.fromEntries(COV_KEYS.map((k) => [k, k === 'dawn' ? 1 : null]));
    for (let i = 0; i < n; i++) {
      await addPastSession({ lat: 36.85, lon: 11.1, spotId: null, group: null, catchCount: i % 3, start: `2026-11-${10 + i}T05:00:00.000Z`, end: `2026-11-${10 + i}T08:00:00.000Z`, x } as never);
    }
  };

  it('are not used before 10 sessions with known conditions', async () => {
    await closed(9);
    expect(await personalCoefficients()).toBeNull();
  });

  it('are fitted from 10 sessions', async () => {
    await closed(10);
    const beta = await personalCoefficients();
    expect(beta).not.toBeNull();
    expect(Object.keys(beta!)).toContain('dawn');
  });
});
