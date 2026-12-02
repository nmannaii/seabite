// Season curves for data/species/*.yaml from OBIS occurrence records (spec 14 §2.9, plan Task 13).
// Run: node species/fetch-season.ts   (rewrites the `season` line of each species file)
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { parse } from 'yaml';

// 14 §2.9: Central Mediterranean. The Tunisian box alone (30–38 N, 7–12 E) has only 7–357 records
// per species in OBIS (checked 2026-12-02), too few for a monthly curve.
const BOX = 'POLYGON((5 30,20 30,20 40,5 40,5 30))';
const OBIS = 'https://api.obis.org/v3/occurrence';

// 14 §2.9: share of a species' records in each month, smoothed with a circular 2-harmonic regression
// ln s(m) = a0 + a1·cos(2πm/12) + b1·sin(2πm/12) + a2·cos(4πm/12) + b2·sin(4πm/12), then scaled to max 1.
export function seasonCurve(counts: number[], totals: number[]): number[] {
  // +0.5 keeps months with no record finite (a standard continuity correction)
  const y = counts.map((c, m) => Math.log((c + 0.5) / (totals[m] + 1)));
  const rows = counts.map((_, m) => {
    const w = (2 * Math.PI * (m + 1)) / 12;
    return [1, Math.cos(w), Math.sin(w), Math.cos(2 * w), Math.sin(2 * w)];
  });
  const beta = leastSquares(rows, y);
  const fitted = rows.map((r) => Math.exp(r.reduce((sum, x, k) => sum + x * beta[k], 0)));
  const top = Math.max(...fitted);
  return fitted.map((v) => Number((v / top).toFixed(3)));
}

// Ordinary least squares through the normal equations (5 unknowns, so plain Gaussian elimination is fine).
function leastSquares(X: number[][], y: number[]): number[] {
  const n = X[0].length;
  const A = Array.from({ length: n }, (_, i) => [
    ...Array.from({ length: n }, (_, j) => X.reduce((s, r) => s + r[i] * r[j], 0)),
    X.reduce((s, r, k) => s + r[i] * y[k], 0),
  ]);
  for (let col = 0; col < n; col++) {
    const pivot = A.reduce((best, row, r) => (r >= col && Math.abs(row[col]) > Math.abs(A[best][col]) ? r : best), col);
    [A[col], A[pivot]] = [A[pivot], A[col]];
    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const f = A[r][col] / A[col][col];
      for (let c = col; c <= n; c++) A[r][c] -= f * A[col][c];
    }
  }
  return A.map((row, i) => row[n] / row[i]);
}

// Monthly record counts for one species in the box (all years).
async function monthlyCounts(scientific: string): Promise<number[]> {
  const counts = Array(12).fill(0);
  let after = '';
  for (;;) {
    const url = `${OBIS}?scientificname=${encodeURIComponent(scientific)}&geometry=${encodeURIComponent(BOX)}&size=5000&fields=id,eventDate${after ? `&after=${after}` : ''}`;
    const page = await (await fetch(url)).json();
    for (const r of page.results) {
      const month = /^\d{4}-(\d{2})/.exec(r.eventDate ?? '')?.[1];
      if (month) counts[Number(month) - 1]++;
    }
    if (page.results.length < 5000) return counts;
    after = page.results[page.results.length - 1].id;
  }
}

if (import.meta.main) {
  const dir = new URL('./', import.meta.url);
  const files = readdirSync(dir).filter((f) => f.endsWith('.yaml')).sort();
  const all: { file: string; counts: number[] }[] = [];
  for (const file of files) {
    const s = parse(readFileSync(new URL(file, dir), 'utf8'));
    all.push({ file, counts: await monthlyCounts(s.scientific) });
  }
  // Sampling effort per month = records of all 12 shore species together ("target-group" background);
  // OBIS gives no month-of-year total for every taxon, so this stands in for "all records that month".
  const totals = Array.from({ length: 12 }, (_, m) => all.reduce((sum, a) => sum + a.counts[m], 0));
  for (const { file, counts } of all) {
    const path = new URL(file, dir);
    const season = seasonCurve(counts, totals);
    const text = readFileSync(path, 'utf8').replace(/^season:.*$/m, `season: [${season.join(', ')}] # OBIS ${counts.reduce((a, b) => a + b, 0)} records, ${new Date().toISOString().slice(0, 10)}`);
    writeFileSync(path, text);
    console.log(file, counts.join(' '));
  }
}
