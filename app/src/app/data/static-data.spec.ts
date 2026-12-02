import { db } from './db';
import { DATA_BASE_URL, forgetManifest, loadStatic } from './static-data';

// A fake GitHub Pages site: manifest.json + one file, with a call counter.
function serveSite(version: string, body: unknown) {
  const calls: string[] = [];
  vi.stubGlobal('fetch', async (url: string) => {
    calls.push(url);
    if (url === DATA_BASE_URL + 'manifest.json') {
      return new Response(JSON.stringify({ files: { species: { version, sha256: 'x', url: 'species.json' } } }));
    }
    if (url === DATA_BASE_URL + 'species.json') return new Response(JSON.stringify(body));
    return new Response('not found', { status: 404 });
  });
  return calls;
}

describe('static data', () => {
  beforeEach(async () => {
    vi.unstubAllGlobals();
    forgetManifest(); // each test serves its own manifest.json
    await db.staticFiles.clear();
  });

  it('downloads once per version', async () => {
    const calls = serveSite('v1', [{ id: 'a' }]);
    expect(await loadStatic('species')).toEqual([{ id: 'a' }]);
    expect(await loadStatic('species')).toEqual([{ id: 'a' }]);
    expect(calls.filter((u) => u.endsWith('species.json')).length).toBe(1);
  });

  it('replaces the copy when the version changes (read at the next app start)', async () => {
    serveSite('v1', [{ id: 'a' }]);
    await loadStatic('species');
    serveSite('v2', [{ id: 'b' }]);
    expect(await loadStatic('species')).toEqual([{ id: 'a' }]); // manifest read once per app start
    forgetManifest(); // next start
    expect(await loadStatic('species')).toEqual([{ id: 'b' }]);
  });

  it('serves the cached copy offline', async () => {
    serveSite('v1', [{ id: 'a' }]);
    await loadStatic('species');
    vi.stubGlobal('fetch', async () => { throw new TypeError('Failed to fetch'); });
    expect(await loadStatic('species')).toEqual([{ id: 'a' }]);
  });

  it('returns null offline with nothing cached', async () => {
    vi.stubGlobal('fetch', async () => { throw new TypeError('Failed to fetch'); });
    expect(await loadStatic('species')).toBeNull();
  });
});
