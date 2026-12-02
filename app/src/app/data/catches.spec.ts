import { SPECIES } from '../testing/seed';
import { type Catch, catchProblems, deleteCatch, listCatches, newCatch, saveCatch } from './catches';

const species = SPECIES.map((s) => (s.id === 'bream' ? { ...s, minSizeCm: 23 } : s));

describe('catches', () => {
  beforeEach(async () => {
    for (const c of await listCatches()) await deleteCatch(c.id);
  });

  it('lists a saved catch first, newest first, with updatedAt set', async () => {
    const older: Catch = { ...newCatch(), time: '2026-11-01T08:00:00.000Z', speciesId: 'bass' };
    const newer: Catch = { ...newCatch(), time: '2026-11-20T08:00:00.000Z', speciesId: 'bream' };
    await saveCatch(older);
    await saveCatch(newer);
    const list = await listCatches();
    expect(list.map((c) => c.id)).toEqual([newer.id, older.id]);
    expect(list[0].updatedAt).toBeTruthy();
    expect(list[0].id).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('warns when the length is below the legal minimum size', () => {
    const small = { ...newCatch(), speciesId: 'bream', lengthMm: 200 };
    expect(catchProblems(small, species, new Date()).warnings).toEqual(['log.belowLegalSize']);
    expect(catchProblems({ ...small, lengthMm: 240 }, species, new Date()).warnings).toEqual([]);
  });

  it('rejects a time in the future and out-of-range sizes', () => {
    const now = new Date('2026-12-02T10:00:00Z');
    const future = { ...newCatch(), speciesId: 'bass', time: '2026-12-02T12:00:00.000Z' };
    expect(catchProblems(future, species, now).errors).toContain('log.futureTime');
    expect(catchProblems({ ...newCatch(), speciesId: 'bass', time: now.toISOString(), weightG: 400_000 }, species, now).errors).toContain('log.weightRange');
    expect(catchProblems({ ...newCatch(), speciesId: '', time: now.toISOString() }, species, now).errors).toContain('log.speciesRequired');
  });
});
