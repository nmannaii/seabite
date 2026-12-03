import { driveLatest, driveUpload } from './drive';

type Call = { url: string; method: string; body?: BodyInit | null; auth?: string | null };

// A fake Drive API: `existing` = id of a seabite-backup.zip already in the app folder, or null.
function fakeDrive(existing: string | null) {
  const calls: Call[] = [];
  vi.stubGlobal('fetch', async (url: string, init: RequestInit = {}) => {
    calls.push({ url, method: init.method ?? 'GET', body: init.body, auth: new Headers(init.headers).get('authorization') });
    if (url.includes('/drive/v3/files?')) return Response.json({ files: existing ? [{ id: existing }] : [] });
    if (url.includes('alt=media')) return new Response('zip-bytes');
    return Response.json({ id: existing ?? 'new-id' });
  });
  return calls;
}

describe('Google Drive backup (app data folder)', () => {
  beforeEach(() => vi.unstubAllGlobals());

  it('creates the file in appDataFolder when there is none', async () => {
    const calls = fakeDrive(null);
    await driveUpload('tok', new Blob(['zip']));
    const upload = calls.find((c) => c.method === 'POST')!;
    expect(upload.url).toBe('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart');
    expect(upload.auth).toBe('Bearer tok');
    const metadata = await (upload.body as FormData).get('metadata') as Blob;
    expect(JSON.parse(await metadata.text())).toEqual({ name: 'seabite-backup.zip', parents: ['appDataFolder'] });
  });

  it('updates the existing file instead of adding a second one', async () => {
    const calls = fakeDrive('abc');
    await driveUpload('tok', new Blob(['zip']));
    expect(calls.some((c) => c.method === 'POST')).toBe(false);
    expect(calls.find((c) => c.method === 'PATCH')?.url).toBe('https://www.googleapis.com/upload/drive/v3/files/abc?uploadType=media');
  });

  it('driveLatest is null when the folder is empty, else the file', async () => {
    fakeDrive(null);
    expect(await driveLatest('tok')).toBeNull();
    fakeDrive('abc');
    expect(await (await driveLatest('tok'))!.text()).toBe('zip-bytes');
  });
});

describe('daily Drive backup', () => {
  it('is due after 24 hours, or when it never ran', async () => {
    const { backupDue } = await import('./drive');
    const now = new Date('2026-12-02T12:00:00Z');
    expect(backupDue(null, now)).toBe(true);
    expect(backupDue('2026-12-01T13:00:00Z', now)).toBe(false);
    expect(backupDue('2026-12-01T11:00:00Z', now)).toBe(true);
  });
});

describe('Drive backup on a new phone (Android Auto Backup restores settings, not catches)', () => {
  it('merges the Drive copy before uploading, so an empty phone never overwrites the history', async () => {
    const { buildBackup } = await import('./backup');
    const { db } = await import('./db');
    const { newCatch, saveCatch, getCatch } = await import('./catches');
    const { getSetting, setSetting } = await import('./settings');
    const { syncToDrive } = await import('./drive');
    await db.catches.clear();
    const old = { ...newCatch(), speciesId: 'bass' };
    await saveCatch(old);
    await setSetting('windUnit', 'kn');
    const remote = await (await buildBackup()).arrayBuffer();
    await db.catches.clear(); // the new phone
    await setSetting('windUnit', 'kmh');

    let uploaded: Blob | null = null;
    vi.stubGlobal('fetch', async (url: string, init: RequestInit = {}) => {
      if (url.includes('/drive/v3/files?')) return Response.json({ files: [{ id: 'abc' }] });
      if (url.includes('alt=media')) return new Response(remote);
      uploaded = init.body as Blob;
      return Response.json({ id: 'abc' });
    });
    await syncToDrive('tok');

    expect(await getCatch(old.id)).toBeTruthy();
    expect(await getSetting('windUnit', 'kmh')).toBe('kmh'); // this phone's settings stay
    const JSZip = (await import('jszip')).default;
    const data = JSON.parse(await (await JSZip.loadAsync(uploaded!)).file('data.json')!.async('string'));
    expect(data.catches.map((c: { id: string }) => c.id)).toEqual([old.id]);
  });
});
