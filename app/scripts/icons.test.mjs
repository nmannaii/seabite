// Every icon written in a template must be in the subset font (scripts/icons.mjs).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ICONS } from './icons.mjs';

const files = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
  e.isDirectory() ? files(join(dir, e.name)) : /\.(html|ts)$/.test(e.name) && !e.name.endsWith('.spec.ts') ? [join(dir, e.name)] : []);

test('every Material Symbol used is in the subset', () => {
  const used = new Set();
  for (const file of files('src/app')) {
    const source = readFileSync(file, 'utf8');
    for (const m of source.matchAll(/material-symbols-rounded[^>]*>\s*([a-z_0-9]+)\s*</g)) used.add(m[1]);
    for (const m of source.matchAll(/icon: '([a-z_0-9]+)'/g)) used.add(m[1]);
  }
  assert.ok(used.size > 10);
  assert.deepEqual([...used].filter((i) => !ICONS.includes(i)), []);
});
