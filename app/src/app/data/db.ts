// The app's local database (IndexedDB through Dexie). One table per kind of record.
// Each new table is added with a new version number below, never by editing an old one.
import { Dexie, type EntityTable } from 'dexie';
import type { Hour } from '../score/model';

// Last forecast downloaded for a 0.1° cell, kept for offline use (plan Review Focus 1).
export type CachedForecast = { key: string; hours: Hour[]; fetchedAt: string };

export const db = new Dexie('seabite') as Dexie & {
  forecasts: EntityTable<CachedForecast, 'key'>;
};

db.version(1).stores({ forecasts: 'key' });
