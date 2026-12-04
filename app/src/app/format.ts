// Formatting for display. Every time is shown in Tunisian time, whatever the phone's zone (Review Focus 3).
// Digits stay Western (0–9) in every language, as in Tunisia ("-u-nu-latn"); the .num class keeps them left-to-right.
import type { Lang } from './i18n';

const TUNIS = 'Africa/Tunis';

export function formatTime(iso: string, lang: Lang): string {
  return new Intl.DateTimeFormat(`${lang}-TN-u-nu-latn`, {
    timeZone: TUNIS, hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).format(new Date(iso));
}

// Date and time, Tunis time: "3 Dec 2026, 06:00".
export function formatDateTime(iso: string, lang: Lang): string {
  return new Intl.DateTimeFormat(`${lang}-TN-u-nu-latn`, {
    timeZone: TUNIS, dateStyle: 'medium', timeStyle: 'short', hourCycle: 'h23',
  }).format(new Date(iso));
}

// "12 min ago", "il y a 3 h"…
export function formatAge(iso: string, now: Date, lang: Lang): string {
  const minutes = Math.round((now.getTime() - Date.parse(iso)) / 60_000);
  const rtf = new Intl.RelativeTimeFormat(`${lang}-u-nu-latn`, { numeric: 'auto', style: 'short' });
  if (minutes < 60) return rtf.format(-minutes, 'minute');
  if (minutes < 48 * 60) return rtf.format(-Math.round(minutes / 60), 'hour');
  return rtf.format(-Math.round(minutes / 1440), 'day');
}

// Weekday in Tunis time: "Sat" (short) or "Saturday" (long), Western digits as everywhere.
export function formatWeekday(iso: string, lang: Lang, style: 'short' | 'long' = 'short'): string {
  return new Intl.DateTimeFormat(`${lang}-TN-u-nu-latn`, { timeZone: TUNIS, weekday: style }).format(new Date(iso));
}

export type WindUnit = 'kmh' | 'kn';

export function formatWind(kmh: number, unit: WindUnit): string {
  return unit === 'kn' ? `${Math.round(kmh / 1.852)} kn` : `${Math.round(kmh)} km/h`;
}

const TUNIS_DATE = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Tunis' }); // YYYY-MM-DD

// The calendar day in Tunisia of an instant, as YYYY-MM-DD (days of the forecast, Review Focus 3).
export function tunisDate(iso: string | Date): string {
  return TUNIS_DATE.format(new Date(iso));
}

// Age stamp of cached data: the time if it is from today (Tunis day), else the date and time,
// so a 3-day-old forecast never reads like this morning's.
export function formatStamp(iso: string, now: Date, lang: Lang): string {
  return tunisDate(iso) === tunisDate(now) ? formatTime(iso, lang) : formatDateTime(iso, lang);
}

// <input type="datetime-local"> in Tunis time, whatever zone the phone is set to (Review Focus 3).
// "sv-SE" formats as "2026-07-01 06:00". Tunisia is UTC+1 all year (no summer time since 2009).
export function toTunisInput(iso: string): string {
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: TUNIS, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).format(new Date(iso)).replace(' ', 'T');
}

export function fromTunisInput(value: string): string {
  return new Date(`${value}:00+01:00`).toISOString();
}
