import { Blob as NodeBlob, File as NodeFile } from 'node:buffer';
import { deleteMaps, downloadMaps, localTiles } from './offline-maps';

const BASE = 'https://example.org/tunisia-base.pmtiles';
const DEPTH = 'https://example.org/tunisia-depth.pmtiles';

function serve(versions = { base: 'v1', depth: 'd1' }) {
  const calls: string[] = [];
  vi.stubGlobal('fetch', async (url: string) => {
    calls.push(url);
    if (url.endsWith('manifest.json')) {
      return new Response(JSON.stringify({ files: {
        base_tiles: { version: versions.base, sha256: 'x', url: BASE },
        depth_tiles: { version: versions.depth, sha256: 'y', url: DEPTH },
      } }));
    }
    const size = url === BASE ? 3000 : 1000;
    return new Response(new Uint8Array(size), { headers: { 'content-length': String(size) } });
  });
  return calls;
}

describe('offline maps', () => {
  beforeEach(async () => {
    vi.unstubAllGlobals();
    // jsdom's Blob cannot be stored by fake-indexeddb (structured clone); real browsers store Blobs fine.
    vi.stubGlobal('Blob', NodeBlob);
    vi.stubGlobal('File', NodeFile);
    await deleteMaps();
  });

  it('downloads both tile files, reports progress up to 1, and keeps them', async () => {
    serve();
    const progress: number[] = [];
    await downloadMaps((p) => progress.push(p));
    expect(progress.at(-1)).toBe(1);
    expect(progress.every((p, i) => i === 0 || p >= progress[i - 1])).toBe(true);
    const base = await localTiles('base_tiles');
    expect(base?.name).toBe('tunisia-base.pmtiles');
    expect(base?.size).toBe(3000);
    expect((await localTiles('depth_tiles'))?.size).toBe(1000);
  });

  it('does not download a file again when its version did not change', async () => {
    serve();
    await downloadMaps(() => {});
    const calls = serve({ base: 'v1', depth: 'd2' });
    await downloadMaps(() => {});
    expect(calls.filter((u) => u.endsWith('.pmtiles'))).toEqual([DEPTH]);
  });

  it('delete removes the files', async () => {
    serve();
    await downloadMaps(() => {});
    await deleteMaps();
    expect(await localTiles('base_tiles')).toBeNull();
  });
});

describe('Wi-Fi only rule', () => {
  it('blocks a download on mobile data when Wi-Fi only is on', async () => {
    const { mayDownload } = await import('./offline-maps');
    expect(mayDownload(true, 'cellular')).toBe(false);
    expect(mayDownload(true, 'wifi')).toBe(true);
    expect(mayDownload(true, 'unknown')).toBe(true); // a browser that cannot tell: let the person decide
    expect(mayDownload(false, 'cellular')).toBe(true);
    expect(mayDownload(true, 'none')).toBe(false);
  });
});
