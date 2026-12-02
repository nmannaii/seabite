// Static data built by GitHub Actions and published on GitHub Pages (design §5.3).
// manifest.json lists each file with a version; a file is downloaded only when its version changed,
// and the last copy is kept for offline use.
import { db } from './db';
import type { Structure } from '../score/model';
import type { PercentileCell } from '../score/stars';

// TODO(owner): replace <owner> with the GitHub account that hosts the seabite repository.
export const DATA_BASE_URL = 'https://<owner>.github.io/seabite/';

export type StaticName = 'species' | 'percentiles' | 'spots' | 'cells';
type Manifest = { files: Partial<Record<StaticName, { version: string; sha256: string; url: string }>> };

export async function loadStatic<T>(name: StaticName): Promise<T | null> {
  const cached = await db.staticFiles.get(name);
  try {
    const manifest: Manifest = await getJson(DATA_BASE_URL + 'manifest.json');
    const entry = manifest.files[name];
    if (!entry) return (cached?.data as T) ?? null;
    if (cached?.version === entry.version) return cached.data as T;
    const data = await getJson(DATA_BASE_URL + entry.url);
    await db.staticFiles.put({ name, version: entry.version, data });
    return data as T;
  } catch {
    return (cached?.data as T) ?? null; // offline: last copy, or nothing
  }
}

async function getJson(url: string): Promise<any> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url}: ${response.status}`);
  return response.json();
}

// site/cells.json and site/percentiles.json (plan Task 15)
export type Cell = { id: string; lat: number; lon: number; gabes: boolean };
export type PercentilesFile = { cells: Record<string, PercentileCell> };

// A place that is not a forecast cell centre uses its nearest cell (design §5.8).
export function nearestCell(cells: Cell[], lat: number, lon: number): Cell | null {
  const kmLike = (c: Cell) => (c.lat - lat) ** 2 + ((c.lon - lon) * Math.cos((lat * Math.PI) / 180)) ** 2;
  return cells.reduce<Cell | null>((best, c) => (!best || kmLike(c) < kmLike(best) ? c : best), null);
}

// site/spots.json (plan Task 18, data/spots/build_spots.py)
export type Spot = {
  id: string;
  names: Record<'en' | 'fr' | 'ar', string>;
  lat: number;
  lon: number;
  structure: Structure;
  shoreNormalDeg: number | null; // null for hand-added spots
  depth50m: number | null; // m, negative below sea level
  governorate: string;
  cellId: string;
  staticScore: number; // 0..1
  restricted: boolean;
  source: 'osm' | 'override';
};

export type TilesName = 'base_tiles' | 'depth_tiles';

// Address and version of the map tiles (plan Task 19): too big for Pages, listed in the manifest with a full URL.
export async function tileEntry(name: TilesName): Promise<{ url: string; version: string } | null> {
  try {
    const manifest: Manifest & { files: Record<string, { url: string; version: string }> } = await getJson(DATA_BASE_URL + 'manifest.json');
    return manifest.files[name] ?? null;
  } catch {
    return null;
  }
}
