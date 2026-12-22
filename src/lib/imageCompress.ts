/**
 * Client-side image compression for free-tier Firestore storage.
 * Resizes and encodes uploaded photos to stay well under the per-photo rule cap (165 KB).
 */

const MAX_ENCODED_LENGTH = 155000; // Strictly below 165,000 char Firestore rule cap

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Could not read image file.'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Invalid image file.'));
    img.src = src;
  });
}

export async function compressListingPhoto(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a valid image file (JPG, PNG, or WebP).');
  }
  if (file.size > 20 * 1024 * 1024) {
    throw new Error('Image file is too large (max 20 MB source).');
  }

  const rawDataUrl = await readFileAsDataUrl(file);
  const img = await loadImage(rawDataUrl);

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas compression is unavailable in this browser.');
  }

  const attempts: { maxDim: number; quality: number; mime: 'image/webp' | 'image/jpeg' }[] = [
    { maxDim: 900, quality: 0.72, mime: 'image/webp' },
    { maxDim: 820, quality: 0.65, mime: 'image/webp' },
    { maxDim: 760, quality: 0.62, mime: 'image/jpeg' },
    { maxDim: 680, quality: 0.54, mime: 'image/jpeg' },
    { maxDim: 580, quality: 0.46, mime: 'image/jpeg' },
    { maxDim: 480, quality: 0.38, mime: 'image/jpeg' },
  ];

  for (const step of attempts) {
    const scale = Math.min(1, step.maxDim / Math.max(img.width, img.height, 1));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));
    canvas.width = width;
    canvas.height = height;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    const encoded = canvas.toDataURL(step.mime, step.quality);
    if (
      encoded.length <= MAX_ENCODED_LENGTH &&
      /^data:image\/(jpeg|webp);base64,/.test(encoded)
    ) {
      return encoded;
    }
  }

  throw new Error('Could not compress this photo small enough. Try a simpler JPG or PNG.');
}
