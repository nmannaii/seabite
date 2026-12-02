// Downloads Material Symbols Rounded with only the icons in scripts/icons.mjs, from the Google Fonts API
// (icon_names), into src/fonts/. Run after changing the list: node scripts/subset-icons.mjs
import { mkdir, writeFile } from 'node:fs/promises';
import { ICONS } from './icons.mjs';

// FILL 0..1 for the filled star; weight 400 and grade 0 only, size 24.
const css = `https://fonts.googleapis.com/css2?family=Material+Symbols+Rounded:opsz,wght,FILL,GRAD@24,400,0..1,0&icon_names=${[...ICONS].sort().join(',')}`;
// The API sends woff2 only to browsers it knows.
const headers = { 'user-agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36' };

const text = await (await fetch(css, { headers })).text();
const url = text.match(/url\((https:[^)]+)\)/)?.[1];
if (!url) throw new Error(`no font URL in:\n${text}`);
await mkdir('src/fonts', { recursive: true });
await writeFile('src/fonts/material-symbols-rounded.woff2', Buffer.from(await (await fetch(url, { headers })).arrayBuffer()));
console.log('src/fonts/material-symbols-rounded.woff2 saved');
