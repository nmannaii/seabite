import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildManifest } from './build-manifest.ts';

test('lists every json file with a content version, not the manifest itself', () => {
  const dir = mkdtempSync(join(tmpdir(), 'site-'));
  writeFileSync(join(dir, 'species.json'), '[1]');
  writeFileSync(join(dir, 'cells.json'), '[2]');
  writeFileSync(join(dir, 'manifest.json'), '{}');
  const m = buildManifest(dir);
  assert.deepEqual(Object.keys(m.files).sort(), ['cells', 'species']);
  assert.equal(m.files.species.url, 'species.json');
  assert.equal(m.files.species.version, m.files.species.sha256.slice(0, 12));
  writeFileSync(join(dir, 'species.json'), '[3]');
  assert.notEqual(buildManifest(dir).files.species.version, m.files.species.version);
});

test('adds the map tile entries of tiles.json as they are (the tiles live on a release)', () => {
  const dir = mkdtempSync(join(tmpdir(), 'site-'));
  const base = { version: 'abc', sha256: 'abcdef', url: 'https://example.org/tunisia-base.pmtiles' };
  writeFileSync(join(dir, 'tiles.json'), JSON.stringify({ base_tiles: base }));
  const m = buildManifest(dir);
  assert.deepEqual(m.files.base_tiles, base);
  assert.equal(m.files.tiles, undefined);
});
