// Checks the three translation catalogs: same keys everywhere, and no emoji in any UI string
// (spec 09 §7.4, plan Task 4). Run with `npm run check:i18n`; CI runs it on every push.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const EMOJI = /\p{Extended_Pictographic}/u;

// "a.b.c" → "text" for every leaf of a nested catalog
function flatten(obj, prefix = '') {
  const out = {};
  for (const [key, value] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (typeof value === 'object' && value !== null) Object.assign(out, flatten(value, path));
    else out[path] = String(value);
  }
  return out;
}

export function checkCatalogs(catalogs) {
  const flat = Object.fromEntries(Object.entries(catalogs).map(([lang, c]) => [lang, flatten(c)]));
  const allKeys = new Set(Object.values(flat).flatMap((c) => Object.keys(c)));
  const problems = [];
  for (const [lang, c] of Object.entries(flat)) {
    for (const key of allKeys) if (!(key in c)) problems.push(`${lang}: missing "${key}"`);
    for (const [key, text] of Object.entries(c)) if (EMOJI.test(text)) problems.push(`${lang}: emoji in "${key}"`);
  }
  if (problems.length) throw new Error(problems.join('\n'));
}

// When run as a script: check the real catalogs in src/i18n/.
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const read = (lang) => JSON.parse(readFileSync(new URL(`../src/i18n/${lang}.json`, import.meta.url), 'utf8'));
  checkCatalogs({ en: read('en'), fr: read('fr'), ar: read('ar') });
  console.log('i18n catalogs OK');
}
