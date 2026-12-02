// Builds site/species.json from data/species/*.yaml (plan Task 13, design §5.8).
// Refuses to write anything while a species is incomplete: a missing value is never replaced by a default.
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs';
import { parse } from 'yaml';
import type { Species } from '../app/src/app/score/model.ts';

const GROUPS = ['predator', 'sparid', 'bottom', 'cephalopod'];

// Returns the list of problems with one species (empty = fine).
export function checkSpecies(s: any): string[] {
  const problems: string[] = [];
  const where = s?.id ?? '(no id)';
  if (!s.id || !s.scientific) problems.push(`${where}: id and scientific name are required`);
  if (!['en', 'fr', 'ar'].every((l) => typeof s.names?.[l] === 'string' && s.names[l].trim())) problems.push(`${where}: names en/fr/ar are required`);
  if (!GROUPS.includes(s.group)) problems.push(`${where}: group must be one of ${GROUPS.join(', ')}`);

  const t = s.temp;
  const ordered = t && t.min < t.prefMin && t.prefMin <= t.prefMax && t.prefMax < t.max;
  if (!ordered) problems.push(`${where}: temp envelope missing or not ordered (min < prefMin ≤ prefMax < max)`);

  const season = s.season;
  const seasonOk = Array.isArray(season) && season.length === 12 && season.every((v: number) => v >= 0 && v <= 1) && Math.max(...season) === 1;
  if (!seasonOk) problems.push(`${where}: season needs 12 monthly values in 0..1 with a maximum of 1`);

  if (s.minSizeCm !== null && !s.sizeRef) problems.push(`${where}: a legal minimum size needs its sizeRef (decree and article)`);
  if (!Array.isArray(s.sources) || s.sources.length === 0) problems.push(`${where}: sources needs at least one link`);
  return problems;
}

// When run as a script: check every species file and write site/species.json.
if (import.meta.main) {
  const dir = new URL('./species/', import.meta.url);
  const files = readdirSync(dir).filter((f) => f.endsWith('.yaml')).sort();
  const species: Species[] = files.map((f) => parse(readFileSync(new URL(f, dir), 'utf8')));
  const problems = species.flatMap(checkSpecies);
  if (problems.length) {
    console.error(`site/species.json NOT written, ${problems.length} problem(s):\n` + problems.join('\n'));
    process.exit(1);
  }
  mkdirSync(new URL('../site/', import.meta.url), { recursive: true });
  writeFileSync(new URL('../site/species.json', import.meta.url), JSON.stringify(species, null, 1) + '\n');
  console.log(`site/species.json: ${species.length} species`);
}
