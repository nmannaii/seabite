// Safety gate. Fixed limits at launch (CLAUDE.md "Safety"); run-up physics (14 §5.1) comes later.
import type { Hour, Structure } from './model.ts';

export type DangerCause = 'gust' | 'waves' | 'storm';

export const MAX_GUST_KMH = 45;
const MAX_HS_ROCKS_M = 1.8; // on rocks and jetties
const MAX_HS_LONG_SWELL_M = 1.0; // on rocks and jetties when the peak period is ≥ 10 s
const LONG_SWELL_PERIOD_S = 10;
const MAX_HS_ANYWHERE_M = 2.5;
const THUNDERSTORM_CODES = [95, 96, 99]; // WMO weather codes used by Open-Meteo

export function dangerAt(hour: Hour, structure: Structure): { dangerous: boolean; causes: DangerCause[] } {
  const causes: DangerCause[] = [];
  if (hour.gustKmh > MAX_GUST_KMH) causes.push('gust');
  if (wavesTooBig(hour, structure)) causes.push('waves');
  if (THUNDERSTORM_CODES.includes(hour.weatherCode)) causes.push('storm');
  return { dangerous: causes.length > 0, causes };
}

function wavesTooBig(hour: Hour, structure: Structure): boolean {
  const hs = hour.hsM;
  if (hs === null) return false;
  if (hs > MAX_HS_ANYWHERE_M) return true;
  if (structure !== 'rocks' && structure !== 'pier') return false;
  const longSwell = hour.peakPeriodS !== null && hour.peakPeriodS >= LONG_SWELL_PERIOD_S;
  return hs > MAX_HS_ROCKS_M || (longSwell && hs > MAX_HS_LONG_SWELL_M);
}

// One hour, every ensemble member: how many forecasts say "dangerous" ("N of M forecasts").
export function dangerFromMembers(members: Hour[], structure: Structure): { hit: number; total: number } {
  const hit = members.filter((m) => dangerAt(m, structure).dangerous).length;
  return { hit, total: members.length };
}

// 14 §5.3: below 10 % of forecasts → none, 10–30 % → caution, 30 % or more → danger.
export function dangerLevel(d: { hit: number; total: number }): 'none' | 'caution' | 'danger' {
  const share = d.total === 0 ? 0 : d.hit / d.total;
  if (share >= 0.3) return 'danger';
  if (share >= 0.1) return 'caution';
  return 'none';
}
