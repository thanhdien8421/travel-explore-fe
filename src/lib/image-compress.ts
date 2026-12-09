/**
 * Shrink photos in the browser before they are uploaded.
 *
 * Phone photos are often 4-6 MB; every later page view then waits for the image
 * optimiser to fetch and resize that original. Limiting uploads to 1920 px JPEG
 * keeps originals around 200-500 KB with no visible loss on the site.
 */

export const MAX_IMAGE_DIMENSION = 1920;
export const JPEG_QUALITY = 0.82;
/** Files below this size are uploaded untouched. */
export const COMPRESS_THRESHOLD_BYTES = 400 * 1024;

/** Target size that keeps the aspect ratio and never upscales. */
export function fitWithin(width: number, height: number, max = MAX_IMAGE_DIMENSION): { width: number; height: number } {
  const scale = Math.min(1, max / Math.max(width, height));
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

/** Name for the re-encoded file: same base name, .jpg extension. */
export function jpegName(fileName: string): string {
  const base = fileName.replace(/\.[^.]+$/, "");
  return `${base || "image"}.jpg`;
}

/** Only still raster photos are worth re-encoding (GIF could be animated, SVG is vector). */
export function shouldCompress(file: Pick<File, "type" | "size">): boolean {
  return /^image\/(jpeg|png|webp|bmp)$/.test(file.type) && file.size > COMPRESS_THRESHOLD_BYTES;
}

/**
 * Returns a smaller JPEG version of `file`, or `file` itself when it is already
 * small, not a photo, or the browser cannot decode it.
 */
export async function compressImage(file: File): Promise<File> {
  if (typeof window === "undefined" || !shouldCompress(file)) return file;

  try {
    const bitmap = await createImageBitmap(file);
    const { width, height } = fitWithin(bitmap.width, bitmap.height);
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    // JPEG has no transparency: paint white under transparent PNGs.
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(bitmap, 0, 0, width, height);
    bitmap.close();

    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", JPEG_QUALITY));
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], jpegName(file.name), { type: "image/jpeg", lastModified: Date.now() });
  } catch (error) {
    console.error("Image compression failed, uploading the original:", error);
    return file;
  }
}
