// Star percentiles per forecast cell, month and species group (spec 14 §6.1, plan Task 15).
// Input: the hourly hindcast of each cell in .cache/hindcast/<cellId>.json (Hour[], written by the
// fetch scripts), site/cells.json and site/species.json. Output: site/percentiles.json.
//   node percentiles/build-percentiles.ts [--cells 5]
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { quantile } from '../../app/src/app/score/factors.ts';
import {
  type CovKey, type Group, type Hour, type Species,
  covariatesForHours, groupRate, groupTempCovariate, starPlace,
} from '../../app/src/app/score/model.ts';
import type { PercentileCell } from '../../app/src/app/score/stars.ts';

type Cell = { id: string; lat: number; lon: number; gabes: boolean };

const COV_KEYS: CovKey[] = ['temp', 'dawn', 'dusk', 'night', 'cloud', 'tide', 'cur', 'cur2', 'windOn', 'windOff', 'wind2', 'hs', 'hs2', 'moon', 'moonOverhead', 'pressure'];
const DECILES = [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1];

const mean = (values: (number | null)[]) => {
  const v = values.filter((x): x is number => x !== null);
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0;
};

export function percentilesForCell(hours: Hour[], cell: Cell, species: Species[]): PercentileCell {
  // Same reference place as the app's stars (Task 8 starPlace): no shore normal, structure "beach".
  const place = starPlace({ lat: cell.lat, lon: cell.lon, shoreNormalDeg: null, structure: 'beach', gabes: cell.gabes });
  // Species-independent covariates once; the temperature term is added per species in groupRate.
  const x = covariatesForHours(hours, place, species[0]);

  const groups: Partial<Record<Group | 'any', Species[]>> = { any: species };
  for (const s of species) (groups[s.group] ??= []).push(s);

  const result: PercentileCell = {};
  for (let month = 1; month <= 12; month++) {
    const idx = hours.map((h, i) => (new Date(h.time).getUTCMonth() + 1 === month ? i : -1)).filter((i) => i >= 0);
    if (idx.length === 0) continue;

    // 14 §6.3: each covariate is centred on its mean for this cell and month
    const means = Object.fromEntries(COV_KEYS.map((k) => [k, mean(idx.map((i) => x[i][k]))])) as Record<CovKey, number>;

    result[month] = { means, groups: {} };
    for (const [group, members] of Object.entries(groups) as [Group | 'any', Species[]][]) {
      const tempMean = mean(idx.map((i) => groupTempCovariate(hours[i].sstC, members, month)));
      const rates = idx.map((i) => groupRate(x[i], hours[i].sstC, members, month, place, means, tempMean));
      result[month].groups[group] = { deciles: DECILES.map((q) => Number(quantile(rates, q).toFixed(4))), tempMean };
    }
  }
  return result;
}

if (import.meta.main) {
  const limit = process.argv.includes('--cells') ? Number(process.argv[process.argv.indexOf('--cells') + 1]) : Infinity;
  const site = new URL('../../site/', import.meta.url);
  const cells: Cell[] = JSON.parse(readFileSync(new URL('cells.json', site), 'utf8'));
  const species: Species[] = JSON.parse(readFileSync(new URL('species.json', site), 'utf8'));

  const out: Record<string, PercentileCell> = {};
  let from = '9999', to = '0000';
  for (const cell of cells.slice(0, limit)) {
    const file = new URL(`../.cache/hindcast/${cell.id}.json`, import.meta.url);
    if (!existsSync(file)) {
      console.warn(`${cell.id}: no hindcast yet, skipped`);
      continue;
    }
    const hours: Hour[] = JSON.parse(readFileSync(file, 'utf8'));
    from = hours[0].time < from ? hours[0].time : from;
    to = hours[hours.length - 1].time > to ? hours[hours.length - 1].time : to;
    out[cell.id] = percentilesForCell(hours, cell, species);
    console.log(`${cell.id}: ${hours.length} hours`);
  }
  const sources = ['Open-Meteo ERA5 archive (weather)', 'Open-Meteo marine era5_ocean (waves)', 'CMEMS MEDSEA_MULTIYEAR_PHY_006_004 (SST, sea level, currents)'];
  writeFileSync(new URL('percentiles.json', site), JSON.stringify({ version: new Date().toISOString().slice(0, 10), hindcast: { from, to, sources }, cells: out }) + '\n');
  console.log(`site/percentiles.json: ${Object.keys(out).length} cells`);
}
