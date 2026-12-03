import { Directory, Filesystem } from '@capacitor/filesystem';
import JSZip from 'jszip';
import { type Catch, getCatch, newCatch, saveCatch } from './catches';
import { db } from './db';
import { buildBackup, restoreBackup } from './backup';
import { alertFor } from './alerts';
import { getSetting, setSetting } from './settings';

const catchAt = (updatedAt: string, notes: string): Catch => ({ ...newCatch(), id: 'c1', speciesId: 'bass', notes, updatedAt });

describe('backup file', () => {
  beforeEach(async () => {
    await db.catches.clear();
    await db.sessions.clear();
    await db.alerts.clear();
  });

  it('round trip restores the same rows, settings and photos', async () => {
    const c = { ...newCatch(), speciesId: 'bass', lengthMm: 400, photoPaths: ['photos/x/1.jpg'] };
    await saveCatch(c);
    await Filesystem.writeFile({ path: 'photos/x/1.jpg', directory: Directory.Data, data: btoa('jpeg!'), recursive: true });
    await setSetting('windUnit', 'kn');
    const saved = await getCatch(c.id);

    const zip = await buildBackup();
    await db.catches.clear();
    await Filesystem.deleteFile({ path: 'photos/x/1.jpg', directory: Directory.Data });
    await setSetting('windUnit', 'kmh');

    const result = await restoreBackup(zip);
    expect(result).toEqual({ added: 1, updated: 0, kept: 0 });
    expect(await getCatch(c.id)).toEqual(saved);
    expect(await getSetting('windUnit', 'kmh')).toBe('kn');
    const photo = await Filesystem.readFile({ path: 'photos/x/1.jpg', directory: Directory.Data });
    expect(atob(photo.data as string)).toBe('jpeg!');
  });

  it('an older copy never overwrites a newer local catch (Review Focus 5)', async () => {
    await db.catches.put(catchAt('2026-11-01T00:00:00.000Z', 'old'));
    const zip = await buildBackup();
    await db.catches.put(catchAt('2026-11-20T00:00:00.000Z', 'new'));
    expect(await restoreBackup(zip)).toEqual({ added: 0, updated: 0, kept: 1 });
    expect((await getCatch('c1'))?.notes).toBe('new');
  });

  it('refuses a file from a newer app version with a clear error', async () => {
    const zip = new JSZip();
    zip.file('data.json', JSON.stringify({ version: 2, catches: [] }));
    await expect(restoreBackup(await zip.generateAsync({ type: 'blob' }))).rejects.toThrow('backup.newerVersion');
  });

  it('carries saved spots; a spot already saved here keeps its local alert', async () => {
    await db.alerts.bulkPut([{ spotId: 'a', minStars: 4 }, { spotId: 'b', minStars: 3 }]);
    const zip = await buildBackup();
    await db.alerts.clear();
    await db.alerts.put({ spotId: 'b', minStars: 5 });
    await restoreBackup(zip);
    expect(await alertFor('a')).toEqual({ spotId: 'a', minStars: 4 });
    expect(await alertFor('b')).toEqual({ spotId: 'b', minStars: 5 });
  });

  it('never writes a file outside photos/ (a crafted backup)', async () => {
    const zip = new JSZip();
    zip.file('data.json', JSON.stringify({ version: 1, catches: [], sessions: [], settings: {} }));
    zip.file('photos/../evil.txt', btoa('x'), { base64: true });
    await restoreBackup(await zip.generateAsync({ type: 'blob' }));
    await expect(Filesystem.stat({ path: 'evil.txt', directory: Directory.Data })).rejects.toBeTruthy();
  });
});
