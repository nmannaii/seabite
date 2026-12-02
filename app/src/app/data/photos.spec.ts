import { Filesystem, Directory } from '@capacitor/filesystem';
import { deleteCatch, getCatch, newCatch, saveCatch } from './catches';
import { addPhoto } from './photos';

// The camera and the JPEG re-encoding need a phone/browser; here they return a fixed small image.
vi.mock('@capacitor/camera', () => ({
  Camera: { getPhoto: async () => ({ base64String: 'AAAA', format: 'jpeg' }) },
  CameraSource: { Camera: 'CAMERA', Photos: 'PHOTOS' },
  CameraResultType: { Base64: 'base64' },
}));

// jsdom has no image decoding or canvas: a 4000 × 3000 photo and a canvas that records its size.
const canvasSizes: [number, number][] = [];
class FakeCanvas {
  constructor(width: number, height: number) {
    canvasSizes.push([width, height]);
  }
  getContext() {
    return { drawImage: () => {} };
  }
  async convertToBlob() {
    return new Blob([new Uint8Array([1, 2, 3])], { type: 'image/jpeg' });
  }
}
beforeEach(() => {
  vi.stubGlobal('createImageBitmap', async () => ({ width: 4000, height: 3000, close: () => {} }));
  vi.stubGlobal('OffscreenCanvas', FakeCanvas);
});

// Filesystem's web version (IndexedDB) is slow when the whole suite runs in parallel: allow 20 s.
describe('catch photos', { timeout: 20_000 }, () => {
  it('saves the photo as a file path, never a blob: or data: URL', async () => {
    const c = newCatch();
    const path = await addPhoto(c.id, 'camera');
    expect(path).toBe(`photos/${c.id}/1.jpg`);
    expect(path).not.toMatch(/^(blob|data):/);
    await saveCatch({ ...c, speciesId: 'bass', photoPaths: [path] });
    expect((await getCatch(c.id))?.photoPaths).toEqual([path]);
    const stat = await Filesystem.stat({ path, directory: Directory.Data });
    expect(Number(stat.size)).toBeGreaterThan(0);
  });

  it('re-encodes to at most 2048 px on the long side (no EXIF survives a canvas)', async () => {
    canvasSizes.length = 0;
    await addPhoto(newCatch().id, 'camera');
    expect(canvasSizes).toEqual([[2048, 1536]]);
  });

  it('numbers photos of one catch 1, 2, …', async () => {
    const c = newCatch();
    await addPhoto(c.id, 'gallery');
    expect(await addPhoto(c.id, 'gallery')).toBe(`photos/${c.id}/2.jpg`);
  });

  it('deleting a catch deletes its photo files', async () => {
    const c = newCatch();
    const path = await addPhoto(c.id, 'camera');
    await saveCatch({ ...c, speciesId: 'bass', photoPaths: [path] });
    await deleteCatch(c.id);
    await expect(Filesystem.stat({ path, directory: Directory.Data })).rejects.toBeTruthy();
  });
});
