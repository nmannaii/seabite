// Draws a photo on a canvas and saves it again as JPEG: the result is at most 2048 px on its long
// side and carries no EXIF data at all, so no GPS position leaves in a backup (spec 09 S-31).
const MAX_SIDE = 2048;

export async function reencodeJpeg(source: Blob): Promise<Blob> {
  const image = await createImageBitmap(source);
  const scale = Math.min(1, MAX_SIDE / Math.max(image.width, image.height));
  const canvas = new OffscreenCanvas(Math.round(image.width * scale), Math.round(image.height * scale));
  canvas.getContext('2d')!.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  return canvas.convertToBlob({ type: 'image/jpeg', quality: 0.85 });
}
