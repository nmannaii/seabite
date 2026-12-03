// The app's local database (IndexedDB through Dexie). One table per kind of record.
// Each new table is added with a new version number below, never by editing an old one.
import { Dexie, type EntityTable } from 'dexie';
import type { SavedSpot } from './alerts';
import type { Hour } from '../score/model';
import type { Catch } from './catches';
import type { Session } from './sessions';

// Last forecast downloaded for a 0.1° cell, kept for offline use (plan Review Focus 1).
export type CachedForecast = { key: string; hours: Hour[]; fetchedAt: string };

// A static data file from GitHub Pages (species, percentiles, spots…) with the manifest version it came from.
export type StaticFile = { name: string; version: string; data: unknown };

// A downloaded map tile file (plan Task 23), kept whole as a Blob.
export type TilesFile = { name: string; version: string; fileName: string; blob: Blob };

export const db = new Dexie('seabite') as Dexie & {
  forecasts: EntityTable<CachedForecast, 'key'>;
  staticFiles: EntityTable<StaticFile, 'name'>;
  tiles: EntityTable<TilesFile, 'name'>;
  catches: EntityTable<Catch, 'id'>;
  sessions: EntityTable<Session, 'id'>;
  alerts: EntityTable<SavedSpot, 'spotId'>;
};

db.version(1).stores({ forecasts: 'key' });
db.version(2).stores({ staticFiles: 'name' });
db.version(3).stores({ tiles: 'name' });
db.version(4).stores({ catches: 'id, time' });
db.version(5).stores({ sessions: 'id, start', catches: 'id, time, sessionId' });
db.version(6).stores({ alerts: 'spotId' });
