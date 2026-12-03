// Google Drive backup, like WhatsApp (plan Task 30, design §5.6): one file, seabite-backup.zip, in the
// owner's hidden app-data folder. The app asks only for drive.appdata: it cannot see any other file.
// Android "play" build only; the F-Droid build and the PWA use the backup file (Task 29).
import { Capacitor } from '@capacitor/core';
import { Network } from '@capacitor/network';
import { SocialLogin } from '@capgo/capacitor-social-login';
import { buildBackup, restoreBackup } from './backup';
import { mayDownload } from './offline-maps';
import { getSetting, setSetting } from './settings';

// TODO(owner): the OAuth "Web application" client id from Google Cloud Console (needed by Android sign-in).
const WEB_CLIENT_ID = '<owner-web-client-id>.apps.googleusercontent.com';
const SCOPE = 'https://www.googleapis.com/auth/drive.appdata';
const NAME = 'seabite-backup.zip';
const API = 'https://www.googleapis.com/drive/v3/files';
const UPLOAD = 'https://www.googleapis.com/upload/drive/v3/files';

// Returns an access token for the app-data folder (asks the person the first time).
export async function driveSignIn(): Promise<string> {
  await SocialLogin.initialize({ google: { webClientId: WEB_CLIENT_ID } });
  const { result } = await SocialLogin.login({ provider: 'google', options: { scopes: [SCOPE] } });
  const token = 'accessToken' in result ? result.accessToken?.token : null;
  if (!token) throw new Error('drive.noAccess');
  return token;
}

async function call(url: string, token: string, init: RequestInit = {}): Promise<Response> {
  const response = await fetch(url, { ...init, headers: { ...init.headers, authorization: `Bearer ${token}` } });
  if (!response.ok) throw new Error(`drive: ${response.status}`);
  return response;
}

// Id of the backup file in the app-data folder, or null.
async function backupId(token: string): Promise<string | null> {
  const query = `spaces=appDataFolder&q=${encodeURIComponent(`name='${NAME}'`)}&fields=files(id)`;
  const { files } = await (await call(`${API}?${query}`, token)).json();
  return files[0]?.id ?? null;
}

// Replaces the previous backup (never two files).
export async function driveUpload(token: string, zip: Blob): Promise<void> {
  const id = await backupId(token);
  if (id) {
    await call(`${UPLOAD}/${id}?uploadType=media`, token, { method: 'PATCH', body: zip });
    return;
  }
  const form = new FormData();
  form.append('metadata', new Blob([JSON.stringify({ name: NAME, parents: ['appDataFolder'] })], { type: 'application/json' }));
  form.append('file', zip);
  await call(`${UPLOAD}?uploadType=multipart`, token, { method: 'POST', body: form });
}

export async function driveLatest(token: string): Promise<Blob | null> {
  const id = await backupId(token);
  return id ? (await call(`${API}/${id}?alt=media`, token)).blob() : null;
}

// Only in the Android "play" build: public/store.json says "play"; the foss build overrides that file
// (android/app/src/foss/assets/public/store.json). The PWA has no Drive backup.
let store: Promise<string> | null = null; // read once: the build never changes while the app runs

export async function driveAvailable(): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) return false;
  store ??= fetch('store.json').then((r) => r.json()).then((j) => j.store, () => 'unknown');
  return (await store) === 'play';
}

const DAY_MS = 86_400_000;

export function backupDue(lastBackup: string | null, now: Date): boolean {
  return lastBackup === null || now.getTime() - Date.parse(lastBackup) >= DAY_MS;
}

// Backs up now and remembers when (Settings button and the daily run).
export async function backUpToDrive(): Promise<void> {
  await syncToDrive(await driveSignIn());
  await setSetting('driveLastBackup', new Date().toISOString());
}

// Merge the Drive copy into this phone first, then upload the result. On a new phone, Android Auto
// Backup brings back the settings (daily backup on) but not the catches: uploading straight away would
// replace the owner's whole history with an empty backup.
export async function syncToDrive(token: string): Promise<void> {
  const remote = await driveLatest(token);
  if (remote) await restoreBackup(remote, false);
  await driveUpload(token, await buildBackup());
}

// Called at app start: once a day, on Wi-Fi, when the owner turned it on. Failures wait for tomorrow.
export async function dailyDriveBackup(): Promise<void> {
  try {
    if (!(await getSetting('driveAuto', false)) || !(await driveAvailable())) return;
    if (!backupDue(await getSetting<string | null>('driveLastBackup', null), new Date())) return;
    if (!mayDownload(true, (await Network.getStatus()).connectionType)) return; // Wi-Fi only
    await backUpToDrive();
  } catch {
    // no network, sign-in refused…: try again at the next start
  }
}
