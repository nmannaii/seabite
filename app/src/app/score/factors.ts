// Small formulas used by the catch-rate model (spec 14 §2).

const DEG = Math.PI / 180;

// 14 §2.5: the shore normal points out to sea, so wind coming FROM the normal's direction blows onshore.
// onshore = max(0, w·cos(from − normal)), offshore = max(0, −w·cos(from − normal)).
export function windComponents(speedKmh: number, fromDeg: number, shoreNormalDeg: number): { onshore: number; offshore: number } {
  const along = speedKmh * Math.cos((fromDeg - shoreNormalDeg) * DEG);
  return { onshore: Math.max(0, along), offshore: Math.max(0, -along) };
}

// 14 §2.6: deep-water wave energy flux P = ρ·g²·Hs²·T / (64π), in kW per metre of wave crest.
export function waveEnergyKwPerM(hsM: number, periodS: number): number {
  const rho = 1025; // sea water, kg/m³
  const g = 9.81;
  return (rho * g * g * hsM * hsM * periodS) / (64 * Math.PI) / 1000;
}

// Species temperature range (AquaMaps envelope): 0 outside min…max, 1 inside the preferred range.
export type Envelope = { min: number; prefMin: number; prefMax: number; max: number };

// 14 §2.1: trapezoid — rises linearly from min to prefMin, flat at 1, falls linearly from prefMax to max.
export function thermalSuitability(tempC: number, env: Envelope): number {
  if (tempC <= env.min || tempC >= env.max) return 0;
  if (tempC < env.prefMin) return (tempC - env.min) / (env.prefMin - env.min);
  if (tempC > env.prefMax) return (env.max - tempC) / (env.max - env.prefMax);
  return 1;
}

// Forecast cells are 0.1° squares (spec 10 §9), named "lat_lon" after their centre, two decimals.
export function cellIdFor(lat: number, lon: number): string {
  // round(x·10 ± tiny) guards against 36.8·10 = 367.99999… landing in the cell below
  const centre = (x: number) => (Math.floor(Math.round(x * 1e6) / 1e5) / 10 + 0.05).toFixed(2);
  return `${centre(lat)}_${centre(lon)}`;
}

// Linear-interpolation quantile, q in 0…1 (used for tidal-flow scaling and ensemble spread).
export function quantile(values: number[], q: number): number {
  const sorted = [...values].sort((a, b) => a - b);
  const pos = q * (sorted.length - 1);
  const lo = Math.floor(pos);
  const hi = Math.min(lo + 1, sorted.length - 1);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
}
