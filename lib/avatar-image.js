import { PNG } from 'pngjs';
import jpeg from 'jpeg-js';

// Avatars are requested at 200px, so these leave plenty of room.
export const AVATAR_LIMITS = {
  timeoutMs: 5000,
  bytes: 2 * 1024 * 1024,
  megapixels: 16,
  decodeMemoryMB: 64
};

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

/**
 * Download an image, giving up when it takes too long or grows past the size
 * limit. Returns null for error responses and oversized bodies.
 */
export async function downloadAvatar(url) {
  const res = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      'Accept': 'image/png,image/jpeg,image/*;q=0.9'
    },
    signal: AbortSignal.timeout(AVATAR_LIMITS.timeoutMs)
  });
  if (!res.ok || !res.body) return null;

  if (Number(res.headers.get('content-length')) > AVATAR_LIMITS.bytes) {
    await res.body.cancel();
    return null;
  }

  // content-length can be missing or wrong, so count the bytes as they arrive.
  const chunks = [];
  let total = 0;
  for await (const chunk of res.body) {
    total += chunk.byteLength;
    if (total > AVATAR_LIMITS.bytes) return null;
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

/**
 * Decode a PNG or JPEG into { width, height, data } with RGBA pixels.
 * Returns null when the image is invalid or too large to decode safely.
 */
export function decodeAvatar(buffer) {
  try {
    if (buffer.length >= 24 && buffer.subarray(0, 8).equals(PNG_SIGNATURE)) {
      // A tiny PNG can claim huge dimensions; check them before decoding.
      const pixels = buffer.readUInt32BE(16) * buffer.readUInt32BE(20);
      if (pixels > AVATAR_LIMITS.megapixels * 1e6) return null;
      const { width, height, data } = PNG.sync.read(buffer);
      return width && height && data ? { width, height, data } : null;
    }

    const { width, height, data } = jpeg.decode(buffer, {
      tolerantDecoding: true,
      maxResolutionInMP: AVATAR_LIMITS.megapixels,
      maxMemoryUsageInMB: AVATAR_LIMITS.decodeMemoryMB
    });
    return width && height && data ? { width, height, data } : null;
  } catch (_) {
    return null;
  }
}
