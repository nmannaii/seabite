// Personal learning, Phase A (design §5.4, plan Task 28): each phone fits its owner's own
// coefficients from their fishing sessions. Used for ranking and "why" only, never for the stars
// (the stars stay comparable with the shared percentiles).
import { COV_KEYS, type CovKey, type Covariates, type Group } from './model.ts';
import { priorsFor } from './priors.ts';

export type SessionRow = { x: Covariates; hours: number; catches: number };
export type Prior = { mean: Record<CovKey, number>; sd: Record<CovKey, number> };

export const MIN_SESSIONS = 10; // fewer closed sessions: the priors are used as they are
const MAX_ITERATIONS = 25;
const INTERCEPT_SD = 10; // the person's own base catch rate: almost free

// Prior for the personal fit: the mean of the four groups' priors (sessions do not say what was
// targeted), at the strictest structure, with sd 0.3 for every key (plan Task 28).
export function personalPrior(): Prior {
  const groups: Group[] = ['predator', 'sparid', 'bottom', 'cephalopod'];
  const priors = groups.map((g) => priorsFor(g, 'rocks', false));
  const mean = Object.fromEntries(COV_KEYS.map((k) => [k, priors.reduce((s, p) => s + p[k], 0) / priors.length]));
  const sd = Object.fromEntries(COV_KEYS.map((k) => [k, 0.3]));
  return { mean, sd } as Prior;
}

// One session's covariates: the mean of each key over its hours (null when never known).
export function averageCovariates(hourly: Covariates[]): Covariates {
  return Object.fromEntries(
    COV_KEYS.map((k) => {
      const known = hourly.map((x) => x[k]).filter((v): v is number => v !== null);
      return [k, known.length ? known.reduce((a, b) => a + b, 0) / known.length : null];
    }),
  ) as Covariates;
}

// Poisson regression, maximum a posteriori with Gaussian priors, by Newton's method:
//   catches_i ~ Poisson(hours_i · exp(a + Σ β_k x_ik)),  β_k ~ Normal(mean_k, sd_k²),  a ~ Normal(0, 10²).
// A missing covariate (null) counts as 0 for that session. Keys never seen keep their prior mean.
export function fitPersonal(rows: SessionRow[], prior: Prior): Record<CovKey, number> {
  if (!rows.length) return { ...prior.mean };
  const keys = COV_KEYS;
  const n = keys.length + 1; // θ = [a, β…]
  const means = [0, ...keys.map((k) => prior.mean[k])];
  const precisions = [1 / INTERCEPT_SD ** 2, ...keys.map((k) => 1 / prior.sd[k] ** 2)];
  const design = rows.map((r) => [1, ...keys.map((k) => r.x[k] ?? 0)]);
  // Start the intercept at the overall log catch rate, the slopes at their priors.
  const totalCatches = rows.reduce((s, r) => s + r.catches, 0);
  const totalHours = rows.reduce((s, r) => s + r.hours, 0);
  const theta = [Math.log(Math.max(totalCatches, 0.5) / totalHours), ...keys.map((k) => prior.mean[k])];

  for (let iteration = 0; iteration < MAX_ITERATIONS; iteration++) {
    // gradient g and negative Hessian H of the log posterior
    const g = theta.map((t, j) => -(t - means[j]) * precisions[j]);
    const H = theta.map((_, j) => theta.map((__, l) => (j === l ? precisions[j] : 0)));
    rows.forEach((r, i) => {
      const x = design[i];
      const mu = r.hours * Math.exp(x.reduce((s, xj, j) => s + xj * theta[j], 0));
      for (let j = 0; j < n; j++) {
        g[j] += (r.catches - mu) * x[j];
        for (let l = 0; l < n; l++) H[j][l] += mu * x[j] * x[l];
      }
    });
    const step = solve(H, g);
    for (let j = 0; j < n; j++) theta[j] += step[j];
    if (Math.max(...step.map(Math.abs)) < 1e-6) break;
  }
  return Object.fromEntries(keys.map((k, j) => [k, theta[j + 1]])) as Record<CovKey, number>;
}

// Solves A·s = b by Gaussian elimination with partial pivoting (A is small: 17 × 17).
function solve(A: number[][], b: number[]): number[] {
  const n = b.length;
  const m = A.map((row, i) => [...row, b[i]]);
  for (let c = 0; c < n; c++) {
    const pivot = m.reduce((best, row, r) => (r >= c && Math.abs(row[c]) > Math.abs(m[best][c]) ? r : best), c);
    [m[c], m[pivot]] = [m[pivot], m[c]];
    for (let r = c + 1; r < n; r++) {
      const f = m[r][c] / m[c][c];
      for (let k = c; k <= n; k++) m[r][k] -= f * m[c][k];
    }
  }
  const s = Array(n).fill(0);
  for (let r = n - 1; r >= 0; r--) {
    s[r] = (m[r][n] - m[r].slice(r + 1, n).reduce((sum, v, k) => sum + v * s[r + 1 + k], 0)) / m[r][r];
  }
  return s;
}

// A small seeded random generator (mulberry32), for repeatable tests.
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
