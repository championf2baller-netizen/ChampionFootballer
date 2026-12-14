// Shared helpers for profile picture uploads.
//
// Why this exists: phone photos are routinely larger than the backend's
// 15MB upload limit, so uploads failed with a generic "Failed to upload
// image" message and the user had no idea why. prepareProfileImage
// validates the file with a clear reason and automatically compresses
// oversized photos (resize + JPEG) so they upload successfully instead
// of being rejected.

export const MAX_PROFILE_IMAGE_BYTES = 15 * 1024 * 1024; // backend multer limit
const COMPRESS_THRESHOLD_BYTES = 14.5 * 1024 * 1024; // compress before hitting the limit
const MAX_DIMENSION = 1024; // plenty for an avatar, keeps files small
const ALLOWED_EXTENSIONS = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'heic', 'heif', 'bmp'];

export function formatFileSize(bytes: number): string {
  return `${(bytes / 1024 / 1024).toFixed(1)}MB`;
}

export function isHeicImage(file: File): boolean {
  return /heic|heif/i.test(file.type) || /\.(heic|heif)$/i.test(file.name);
}

/** Returns a user-facing error message, or null when the file is acceptable. */
export function validateImageFile(file: File): string | null {
  const extension = file.name.split('.').pop()?.toLowerCase() || '';
  const isImage = file.type.startsWith('image/') || ALLOWED_EXTENSIONS.includes(extension);
  if (!isImage) {
    return 'Invalid file format. Please upload a valid image file (JPEG, PNG, WEBP, etc.).';
  }
  return null;
}

type DecodedImage = {
  source: CanvasImageSource;
  width: number;
  height: number;
  close?: () => void;
};

async function decodeImage(file: File): Promise<DecodedImage | null> {
  // Preferred: createImageBitmap (applies EXIF orientation where supported)
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' } as ImageBitmapOptions);
      return { source: bitmap, width: bitmap.width, height: bitmap.height, close: () => bitmap.close() };
    } catch {
      try {
        const bitmap = await createImageBitmap(file);
        return { source: bitmap, width: bitmap.width, height: bitmap.height, close: () => bitmap.close() };
      } catch {
        // fall through to <img> decoding
      }
    }
  }

  // Fallback: decode through an <img> element
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('decode failed'));
      el.src = objectUrl;
    });
    return { source: img, width: img.naturalWidth, height: img.naturalHeight };
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function canvasToJpegBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob((blob) => resolve(blob), 'image/jpeg', quality));
}

/**
 * Validates a chosen profile image and, when it is too large for the
 * server limit (or in HEIC format, which most browsers cannot display),
 * converts it to a resized JPEG that will upload successfully.
 *
 * Returns { file } ready to upload, or { error } with the exact reason
 * to show the user.
 */
export async function prepareProfileImage(
  file: File
): Promise<{ file: File } | { error: string }> {
  const validationError = validateImageFile(file);
  if (validationError) return { error: validationError };

  const tooLarge = file.size > COMPRESS_THRESHOLD_BYTES;
  const heic = isHeicImage(file);
  if (!tooLarge && !heic) return { file };

  const decoded = await decodeImage(file);
  if (!decoded || decoded.width === 0 || decoded.height === 0) {
    if (heic) {
      return {
        error:
          'This photo format (HEIC) is not supported here. Please choose a JPEG or PNG photo.',
      };
    }
    return {
      error: `Image is too large (${formatFileSize(file.size)}). Please choose an image under 15MB.`,
    };
  }

  try {
    const scale = Math.min(1, MAX_DIMENSION / Math.max(decoded.width, decoded.height));
    const width = Math.max(1, Math.round(decoded.width * scale));
    const height = Math.max(1, Math.round(decoded.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return {
        error: `Image is too large (${formatFileSize(file.size)}). Please choose an image under 15MB.`,
      };
    }
    // JPEG has no transparency; use a white background instead of black.
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(decoded.source, 0, 0, width, height);

    const blob = await canvasToJpegBlob(canvas, 0.85);
    if (!blob) {
      return {
        error: `Image is too large (${formatFileSize(file.size)}). Please choose an image under 15MB.`,
      };
    }
    if (blob.size > MAX_PROFILE_IMAGE_BYTES) {
      return {
        error: `Image is too large (${formatFileSize(file.size)}). Please choose an image under 15MB.`,
      };
    }

    const baseName = file.name.replace(/\.[^.]+$/, '') || 'profile-picture';
    return { file: new File([blob], `${baseName}.jpg`, { type: 'image/jpeg' }) };
  } finally {
    decoded.close?.();
  }
}
