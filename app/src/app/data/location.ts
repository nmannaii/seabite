// Where the user is fishing: the phone's position, or a coastal governorate they chose.
import { Geolocation } from '@capacitor/geolocation';
import { getSetting } from './settings';

export type PlaceChoice = { lat: number; lon: number; label: string }; // label = translation key

// One sea point per coastal governorate (a main fishing harbour), used when there is no GPS.
export const GOVERNORATES: { id: string; lat: number; lon: number }[] = [
  { id: 'jendouba', lat: 36.96, lon: 8.76 }, // Tabarka
  { id: 'bizerte', lat: 37.28, lon: 9.88 },
  { id: 'ariana', lat: 36.95, lon: 10.25 }, // Raoued
  { id: 'tunis', lat: 36.81, lon: 10.32 }, // La Goulette
  { id: 'benarous', lat: 36.78, lon: 10.29 }, // Radès
  { id: 'nabeul', lat: 36.85, lon: 11.1 }, // Kélibia
  { id: 'sousse', lat: 35.83, lon: 10.65 },
  { id: 'monastir', lat: 35.77, lon: 10.84 },
  { id: 'mahdia', lat: 35.5, lon: 11.08 },
  { id: 'sfax', lat: 34.72, lon: 10.78 },
  { id: 'gabes', lat: 33.9, lon: 10.12 },
  { id: 'medenine', lat: 33.88, lon: 10.87 }, // Djerba, Houmt Souk
];

// The governorate id of a chosen place, or null when the place comes from GPS.
export function governorateId(place: PlaceChoice | null): string | null {
  return place?.label.match(/^gov\.(.+)$/)?.[1] ?? null;
}

// The place for a governorate the user picked.
export function governoratePlace(id: string): PlaceChoice | null {
  const gov = GOVERNORATES.find((g) => g.id === id);
  return gov ? { lat: gov.lat, lon: gov.lon, label: `gov.${gov.id}` } : null;
}

// GPS first; if refused or unavailable, the governorate saved in settings; else null (the screen asks).
export async function getPlace(): Promise<PlaceChoice | null> {
  try {
    const { coords } = await Geolocation.getCurrentPosition({ timeout: 10_000, maximumAge: 10 * 60_000 });
    return { lat: coords.latitude, lon: coords.longitude, label: 'place.here' };
  } catch {
    return governoratePlace(await getSetting<string>('place', ''));
  }
}
