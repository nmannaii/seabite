// Catch photos (plan Task 25): files in the app's own data folder, photos/<catchId>/<n>.jpg.
// A catch stores these paths only, never blob: or data: URLs (they die with the page).
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { Capacitor } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { reencodeJpeg } from './reencode';

export const MAX_PHOTOS = 4; // spec 09 S-31

export async function addPhoto(catchId: string, source: 'camera' | 'gallery'): Promise<string> {
  const photo = await Camera.getPhoto({
    source: source === 'camera' ? CameraSource.Camera : CameraSource.Photos,
    resultType: CameraResultType.Uri,
    quality: 90,
  });
  const original = await (await fetch(photo.webPath!)).blob();
  const jpeg = await reencodeJpeg(original); // ≤ 2048 px, no EXIF (no location)

  const folder = `photos/${catchId}`;
  const existing = await Filesystem.readdir({ path: folder, directory: Directory.Data }).catch(() => ({ files: [] }));
  const path = `${folder}/${existing.files.length + 1}.jpg`;
  await Filesystem.writeFile({ path, directory: Directory.Data, data: await toBase64(jpeg), recursive: true });
  return path;
}

// Something an <img> can show. Android: a local URL served by Capacitor; PWA: the file read back.
export async function photoUrl(path: string): Promise<string> {
  if (Capacitor.isNativePlatform()) {
    const { uri } = await Filesystem.getUri({ path, directory: Directory.Data });
    return Capacitor.convertFileSrc(uri);
  }
  const { data } = await Filesystem.readFile({ path, directory: Directory.Data });
  return typeof data === 'string' ? `data:image/jpeg;base64,${data}` : URL.createObjectURL(data);
}

export async function deletePhotos(catchId: string): Promise<void> {
  await Filesystem.rmdir({ path: `photos/${catchId}`, directory: Directory.Data, recursive: true }).catch(() => {});
}

// Filesystem.writeFile takes base64 text; FileReader makes it without a byte-by-byte loop.
export function toBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve((reader.result as string).split(',')[1]);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}
