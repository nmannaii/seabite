// Writes site/manifest.json: every data file with a version taken from its content (design §5.3),
// so the app downloads a file again only when it really changed.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

type Entry = { version: string; sha256: string; url: string };

export function buildManifest(siteDir: string): { files: Record<string, Entry> } {
  const files: Record<string, Entry> = {};
  // tiles.json is written by the tiles workflow: the .pmtiles files are too big for Pages and live on a
  // release, so their entries are copied as they are (plan Task 19).
  const skip = ['manifest.json', 'tiles.json'];
  for (const file of readdirSync(siteDir).filter((f) => f.endsWith('.json') && !skip.includes(f)).sort()) {
    const sha256 = createHash('sha256').update(readFileSync(join(siteDir, file))).digest('hex');
    files[file.replace(/\.json$/, '')] = { version: sha256.slice(0, 12), sha256, url: file };
  }
  if (existsSync(join(siteDir, 'tiles.json'))) Object.assign(files, JSON.parse(readFileSync(join(siteDir, 'tiles.json'), 'utf8')));
  return { files };
}

if (import.meta.main) {
  const site = new URL('../site/', import.meta.url).pathname;
  const manifest = buildManifest(site);
  writeFileSync(join(site, 'manifest.json'), JSON.stringify(manifest, null, 1) + '\n');
  console.log('site/manifest.json:', Object.keys(manifest.files).join(', ') || '(no files)');
}
