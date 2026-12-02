// Static data built by GitHub Actions and published on GitHub Pages (design §5.3).
// manifest.json lists each file with a version; a file is downloaded only when its version changed,
// and the last copy is kept for offline use.
import { db } from './db';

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
