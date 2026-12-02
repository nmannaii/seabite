// Fishing sessions (plan Task 26): the time someone fished at a place, with or without catches.
// Blank sessions matter: without them the model only ever sees good days (spec 13 §5).
import { cellIdFor } from '../score/factors';
import type { CovKey, Covariates, Group } from '../score/model';
import { MIN_SESSIONS, fitPersonal, personalPrior } from '../score/learn';
import { db } from './db';

export type Session = {
  id: string;
  start: string; // ISO, UTC
  end: string | null; // null = still fishing
  lat: number; // private
  lon: number;
  spotId: string | null;
  cellId: string;
  group: Group | null; // what they fished for; null = anything
  catchCount: number;
  x?: Covariates | null; // mean conditions during the session, saved when it stops (for learning)
  updatedAt: string;
};

// Hours fished in a closed session.
export function sessionHours(s: Session): number {
  return s.end === null ? 0 : (Date.parse(s.end) - Date.parse(s.start)) / 3_600_000;
}

export async function openSession(): Promise<Session | null> {
  return (await db.sessions.filter((s) => s.end === null).first()) ?? null;
}

export async function listSessions(): Promise<Session[]> {
  return db.sessions.orderBy('start').reverse().toArray();
}

// Only one open session at a time (errors are translation keys).
export async function startSession(where: { lat: number; lon: number; spotId?: string | null }, group: Group | null = null): Promise<Session> {
  if (await openSession()) throw new Error('session.alreadyOpen');
  const now = new Date().toISOString();
  const session: Session = {
    id: crypto.randomUUID(), start: now, end: null, lat: where.lat, lon: where.lon, spotId: where.spotId ?? null,
    cellId: cellIdFor(where.lat, where.lon), group, catchCount: 0, updatedAt: now,
  };
  await db.sessions.put(session);
  return session;
}

export async function stopSession(id: string, catchCount: number, x: Covariates | null = null): Promise<void> {
  const now = new Date().toISOString();
  await db.sessions.update(id, { end: now, catchCount, x, updatedAt: now });
}

// The owner's own coefficients (design §5.4 Phase A), or null before MIN_SESSIONS closed sessions
// with known conditions. Refit each time it is asked for: a few dozen sessions take milliseconds.
export async function personalCoefficients(): Promise<Record<CovKey, number> | null> {
  const rows = (await db.sessions.toArray())
    .filter((s) => s.end !== null && s.x)
    .map((s) => ({ x: s.x!, hours: sessionHours(s), catches: s.catchCount }))
    .filter((r) => r.hours > 0);
  return rows.length >= MIN_SESSIONS ? fitPersonal(rows, personalPrior()) : null;
}

export async function addPastSession(s: Omit<Session, 'id' | 'cellId' | 'updatedAt'>): Promise<Session> {
  if (!s.end || Date.parse(s.end) <= Date.parse(s.start)) throw new Error('session.endBeforeStart');
  if (Date.parse(s.end) > Date.now()) throw new Error('session.future');
  const session: Session = { ...s, id: crypto.randomUUID(), cellId: cellIdFor(s.lat, s.lon), updatedAt: new Date().toISOString() };
  await db.sessions.put(session);
  return session;
}
