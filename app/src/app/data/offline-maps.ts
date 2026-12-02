// Offline maps (plan Task 23): the two .pmtiles files are downloaded once and kept in the local
// database as Blobs, so the map works at sea without a network. The same code runs in the Android
// app (WebView) and the PWA; IndexedDB keeps large Blobs on disk, not in memory.
import { db } from './db';
import { type TilesName, forgetManifest, tileEntry } from './static-data';

const NAMES: TilesName[] = ['base_tiles', 'depth_tiles'];

// onProgress gets 0..1 over both files. A file whose version did not change is not downloaded again.
export async function downloadMaps(onProgress: (p: number) => void): Promise<void> {
  forgetManifest(); // the person asked: look for a new version now
  const entries = await Promise.all(NAMES.map(tileEntry));
  if (entries.some((e) => !e)) throw new Error('map tiles are not published yet');
  const todo = [];
  for (const [i, name] of NAMES.entries()) {
    const kept = await db.tiles.get(name);
    if (kept?.version !== entries[i]!.version) todo.push({ name, ...entries[i]! });
  }
  onProgress(0);
  for (const [i, file] of todo.entries()) {
    const blob = await fetchBlob(file.url, (p) => onProgress((i + p) / todo.length));
    await db.tiles.put({ name: file.name, version: file.version, fileName: file.url.split('/').pop()!, blob });
  }
  onProgress(1);
}

const PIECE_BYTES = 8_000_000;

// Reads the response piece by piece to report progress (content-length is the total). Every 8 MB the
// pieces are joined into a Blob, which the browser may keep on disk: a 300 MB file never sits in
// JavaScript memory as one array.
async function fetchBlob(url: string, onProgress: (p: number) => void): Promise<Blob> {
  const response = await fetch(url);
  if (!response.ok || !response.body) throw new Error(`${url}: ${response.status}`);
  const total = Number(response.headers.get('content-length')) || 0;
  const reader = response.body.getReader();
  const blobs: Blob[] = [];
  let piece: Uint8Array[] = [];
  let pieceBytes = 0;
  let received = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    piece.push(value);
    pieceBytes += value.length;
    received += value.length;
    if (pieceBytes >= PIECE_BYTES) {
      blobs.push(new Blob(piece as BlobPart[]));
      piece = [];
      pieceBytes = 0;
    }
    if (total) onProgress(Math.min(1, received / total));
  }
  return new Blob([...blobs, new Blob(piece as BlobPart[])]);
}

// The downloaded file, or null (the map then uses the online URL).
export async function localTiles(name: TilesName): Promise<File | null> {
  const kept = await db.tiles.get(name);
  return kept ? new File([kept.blob], kept.fileName) : null;
}

export async function deleteMaps(): Promise<void> {
  await db.tiles.clear();
}

// Size in bytes of what is stored, for the settings screen.
export async function storedMapsSize(): Promise<number> {
  return (await db.tiles.toArray()).reduce((sum, t) => sum + t.blob.size, 0);
}

// "Wi-Fi only" (on by default): no download on mobile data. 'unknown' = a browser that cannot tell.
export function mayDownload(wifiOnly: boolean, connection: 'wifi' | 'cellular' | 'none' | 'unknown'): boolean {
  if (connection === 'none') return false;
  return !wifiOnly || connection !== 'cellular';
}
