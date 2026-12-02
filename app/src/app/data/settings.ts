import { Preferences } from '@capacitor/preferences';

// Small user settings (language, theme, units…) stored as JSON in Capacitor Preferences:
// SharedPreferences on Android (covered by Android Auto Backup, design §5.6), localStorage on the web.

export async function getSetting<T>(key: string, fallback: T): Promise<T> {
  const { value } = await Preferences.get({ key });
  return value === null ? fallback : (JSON.parse(value) as T);
}

export async function setSetting<T>(key: string, value: T): Promise<void> {
  await Preferences.set({ key, value: JSON.stringify(value) });
}
