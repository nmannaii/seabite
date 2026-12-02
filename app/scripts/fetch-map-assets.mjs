// Downloads the map labels' glyphs and the sprites once, so the map works offline (plan Task 33).
// Only the ranges Tunisia needs: Latin (French), Arabic and punctuation. Run again after a
// @protomaps/basemaps upgrade: node scripts/fetch-map-assets.mjs
import { mkdir, writeFile } from 'node:fs/promises';

const BASE = 'https://protomaps.github.io/basemaps-assets';
const FONTS = ['Noto Sans Regular', 'Noto Sans Medium', 'Noto Sans Italic'];
const RANGES = [0, 256, 512, 768, 1536, 1792, 2048, 8192, 64256, 64512, 64768, 65024]; // start of each 256 block
const SPRITES = ['light', 'dark'].flatMap((t) => ['.json', '.png', '@2x.json', '@2x.png'].map((ext) => `${t}${ext}`));

async function save(url, path) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${response.status} ${url}`);
  await writeFile(path, Buffer.from(await response.arrayBuffer()));
}

for (const font of FONTS) {
  await mkdir(`public/map/fonts/${font}`, { recursive: true });
  for (const start of RANGES) {
    const range = `${start}-${start + 255}`;
    await save(`${BASE}/fonts/${encodeURIComponent(font)}/${range}.pbf`, `public/map/fonts/${font}/${range}.pbf`);
  }
}
await mkdir('public/map/sprites', { recursive: true });
for (const file of SPRITES) await save(`${BASE}/sprites/v4/${file}`, `public/map/sprites/${file}`);
console.log('map assets saved in public/map/');
