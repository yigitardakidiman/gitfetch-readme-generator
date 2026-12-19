// Encoding for the `config` query parameter of /api/svg.
//
// Two formats are accepted by the server:
//   - raw:        base64url(JSON)                    (every URL made before compression)
//   - compressed: "z1." + base64url(deflate-raw(JSON))
// The "." in the prefix is outside the base64url alphabet, so a raw value can
// never be mistaken for a compressed one. Old README embeds keep working.

export const COMPRESSED_CONFIG_PREFIX = 'z1.';

// Rendered request length grows roughly 2x behind GitHub's image proxy, and
// 8 KB request lines are a common server default.
export const EMBED_URL_LENGTH = { warn: 3000, danger: 4000 };

export function bytesToBase64Url(bytes) {
  let base64;
  if (typeof Buffer !== 'undefined' && typeof Buffer.from === 'function') {
    base64 = Buffer.from(bytes).toString('base64');
  } else {
    const chunkSize = 0x8000;
    const chunks = [];
    for (let i = 0; i < bytes.length; i += chunkSize) {
      chunks.push(String.fromCharCode.apply(null, bytes.subarray(i, i + chunkSize)));
    }
    base64 = btoa(chunks.join(''));
  }
  return base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/**
 * Raw format: base64url of the JSON text. Synchronous, works everywhere.
 */
export function encodeConfigRaw(obj) {
  try {
    return bytesToBase64Url(new TextEncoder().encode(JSON.stringify(obj)));
  } catch (e) {
    console.warn('Base64 encode error:', e);
    return '';
  }
}

async function deflateRaw(bytes) {
  const stream = new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

/**
 * Compressed format when the runtime supports it and it is actually shorter;
 * otherwise the raw format.
 */
export async function encodeConfig(obj) {
  const raw = encodeConfigRaw(obj);
  if (!raw || typeof CompressionStream === 'undefined') return raw;
  try {
    const compressed = await deflateRaw(new TextEncoder().encode(JSON.stringify(obj)));
    const candidate = COMPRESSED_CONFIG_PREFIX + bytesToBase64Url(compressed);
    return candidate.length < raw.length ? candidate : raw;
  } catch (e) {
    console.warn('Config compression failed, using raw config:', e);
    return raw;
  }
}
