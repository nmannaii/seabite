// The catch log (spec 09 S-30/S-31, plan Task 24). Private, on the phone only; backed up later (Task 29).
import { tunisDate } from '../format';
import type { Species } from '../score/model';
import { db } from './db';
import { deletePhotos } from './photos';

export const TECHNIQUES = ['surfcasting', 'bottom', 'float', 'spinning', 'jigging', 'spearfishing', 'other'] as const;

export type Catch = {
  id: string;
  time: string; // ISO, UTC
  speciesId: string;
  weightG: number | null;
  lengthMm: number | null;
  count: number;
  released: boolean;
  spotId: string | null;
  lat: number | null; // private: never shared
  lon: number | null;
  bait: string;
  technique: string;
  notes: string;
  photoPaths: string[]; // files in the app's data folder (Task 25), never blob: or data: URLs
  sessionId: string | null; // the fishing session it was caught in (Task 26)
  updatedAt: string;
};

export function newCatch(): Catch {
  return {
    id: crypto.randomUUID(), time: new Date().toISOString(), speciesId: '', weightG: null, lengthMm: null,
    count: 1, released: false, spotId: null, lat: null, lon: null, bait: '', technique: '', notes: '',
    photoPaths: [], sessionId: null, updatedAt: '',
  };
}

export async function saveCatch(c: Catch): Promise<void> {
  await db.catches.put({ ...c, updatedAt: new Date().toISOString() });
}

export async function listCatches(): Promise<Catch[]> {
  return db.catches.orderBy('time').reverse().toArray();
}

export async function getCatch(id: string): Promise<Catch | undefined> {
  return db.catches.get(id);
}

export async function deleteCatch(id: string): Promise<void> {
  await db.catches.delete(id);
  await deletePhotos(id);
}

// Recreational catch limit: 5 kg a day per angler, unless it is one single fish heavier than that
// (arrêté du 21 avril 2025 relatif à la pêche maritime de plaisance, JORT n° 48, art. 15).
export const DAILY_LIMIT_G = 5000;

// Weight kept (not released) on the Tunis calendar day of `time`, from the other catches of the log.
export function keptThatDayG(others: Catch[], time: string): number {
  const day = tunisDate(time);
  return others.filter((o) => !o.released && tunisDate(o.time) === day).reduce((sum, o) => sum + (o.weightG ?? 0), 0);
}

// S-31 rules. errors block saving; warnings are shown (translation keys).
// keptBeforeG: weight already kept that day in other catches (keptThatDayG).
export function catchProblems(c: Catch, species: Species[], now: Date, keptBeforeG = 0): { errors: string[]; warnings: string[] } {
  const errors: string[] = [];
  const warnings: string[] = [];
  if (!c.speciesId) errors.push('log.speciesRequired');
  if (Date.parse(c.time) > now.getTime()) errors.push('log.futureTime');
  if (c.weightG !== null && (c.weightG < 10 || c.weightG > 300_000)) errors.push('log.weightRange'); // 0.01–300 kg
  if (c.lengthMm !== null && (c.lengthMm < 10 || c.lengthMm > 4000)) errors.push('log.lengthRange'); // 1–400 cm
  if (c.notes.length > 2000) errors.push('log.notesTooLong');
  const minCm = species.find((s) => s.id === c.speciesId)?.minSizeCm;
  if (minCm && c.lengthMm !== null && c.lengthMm < minCm * 10) warnings.push('log.belowLegalSize');
  const oneBigFish = keptBeforeG === 0 && c.count === 1;
  if (!c.released && c.weightG !== null && keptBeforeG + c.weightG > DAILY_LIMIT_G && !oneBigFish) warnings.push('log.overDailyLimit');
  return { errors, warnings };
}

// Fish logged during a session (a row with count 3 is 3 fish).
export async function sessionCatchCount(sessionId: string): Promise<number> {
  return (await db.catches.where({ sessionId }).toArray()).reduce((sum, c) => sum + c.count, 0);
}
