// Backup file (plan Task 29, design §5.6): one .zip with data.json and the photo files.
// Used for the file export/import (F-Droid, PWA) and as the Google Drive copy (Task 30).
import { Capacitor } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import JSZip from 'jszip';
import type { SavedSpot } from './alerts';
import type { Catch } from './catches';
import { db } from './db';
import type { Session } from './sessions';
import { toBase64 } from './photos';
import { getSetting, setSetting } from './settings';

const VERSION = 1;
// Settings worth carrying to a new phone (not the downloaded maps or caches).
const SETTINGS = ['lang', 'theme', 'windUnit', 'place', 'mapsWifiOnly'];

type Row = { id: string; updatedAt: string };

export async function buildBackup(): Promise<Blob> {
  const [catches, sessions, savedSpots] = await Promise.all([db.catches.toArray(), db.sessions.toArray(), db.alerts.toArray()]);
  const settings: Record<string, unknown> = {};
  for (const key of SETTINGS) {
    const value = await getSetting<unknown>(key, undefined);
    if (value !== undefined) settings[key] = value;
  }
  const zip = new JSZip();
  zip.file('data.json', JSON.stringify({ version: VERSION, exportedAt: new Date().toISOString(), catches, sessions, savedSpots, settings }));
  for (const path of catches.flatMap((c) => c.photoPaths)) {
    const file = await Filesystem.readFile({ path, directory: Directory.Data }).catch(() => null);
    if (file) zip.file(path, file.data, { base64: typeof file.data === 'string' });
  }
  return zip.generateAsync({ type: 'blob' });
}

// Merges by id: a row is replaced only by a newer copy (updatedAt); nothing is ever deleted.
// `withSettings` false: rows and photos only (the daily Drive merge must not undo this phone's settings).
export async function restoreBackup(file: Blob, withSettings = true): Promise<{ added: number; updated: number; kept: number }> {
  const zip = await JSZip.loadAsync(file).catch(() => {
    throw new Error('backup.notABackup'); // not a zip at all
  });
  const entry = zip.file('data.json');
  if (!entry) throw new Error('backup.notABackup');
  const data = JSON.parse(await entry.async('string'));
  if (data.version > VERSION) throw new Error('backup.newerVersion');

  const counts = { added: 0, updated: 0, kept: 0 };
  const merge = async <T extends Row>(rows: T[], get: (id: string) => Promise<T | undefined>, put: (row: T) => Promise<unknown>) => {
    for (const row of rows ?? []) {
      const local = await get(row.id);
      if (!local) counts.added++;
      else if (row.updatedAt > local.updatedAt) counts.updated++;
      else {
        counts.kept++;
        continue;
      }
      await put(row);
    }
  };
  await merge<Catch>(data.catches, (id) => db.catches.get(id), (row) => db.catches.put(row));
  await merge<Session>(data.sessions, (id) => db.sessions.get(id), (row) => db.sessions.put(row));
  // Saved spots have no date: a spot already saved on this phone keeps its own alert.
  for (const saved of (data.savedSpots ?? []) as SavedSpot[]) {
    if (!(await db.alerts.get(saved.spotId))) await db.alerts.put(saved);
  }

  if (withSettings) for (const [key, value] of Object.entries(data.settings ?? {})) await setSetting(key, value);
  // Photos: written back only when missing, and never outside photos/ (a crafted file could say "..").
  // (a photo file never changes once taken).
  for (const path of Object.keys(zip.files).filter((p) => p.startsWith('photos/') && !p.split('/').includes('..') && !zip.files[p].dir)) {
    const exists = await Filesystem.stat({ path, directory: Directory.Data }).then(() => true, () => false);
    if (!exists) {
      await Filesystem.writeFile({ path, directory: Directory.Data, data: await zip.files[path].async('base64'), recursive: true });
    }
  }
  return counts;
}

// Export: on Android the share sheet (save to Files, send to a computer…); in the browser a download.
export async function exportBackup(): Promise<void> {
  const blob = await buildBackup();
  const name = `seabite-backup-${new Date().toISOString().slice(0, 10)}.zip`;
  if (Capacitor.isNativePlatform()) {
    const { uri } = await Filesystem.writeFile({ path: name, directory: Directory.Cache, data: await toBase64(blob) });
    await Share.share({ files: [uri] });
    return;
  }
  const link = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: name });
  link.click();
  URL.revokeObjectURL(link.href);
}

// What the screens show after a restore (Settings and onboarding): the counts, or why it failed.
// `getZip` may give null when there is no backup to restore (Google Drive).
export async function restoreMessage(getZip: () => Promise<Blob | null>, noneKey: string): Promise<{ key: string; params?: object }> {
  try {
    const zip = await getZip();
    return zip ? { key: 'backup.restored', params: await restoreBackup(zip) } : { key: noneKey };
  } catch (e) {
    const key = (e as Error).message;
    return { key: key.startsWith('backup.') ? key : 'drive.failed' };
  }
}
