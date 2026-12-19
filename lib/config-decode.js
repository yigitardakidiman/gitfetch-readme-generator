import { inflateRawSync } from 'node:zlib';
import { COMPRESSED_CONFIG_PREFIX } from './config-codec.js';

/**
 * Turn a `config` query value (raw or compressed) back into JSON text.
 * Returns null when it cannot be decoded or decodes to more than maxLength.
 * Server-only: uses node:zlib.
 */
export function decodeConfigParam(configParam, maxLength) {
  if (typeof configParam !== 'string' || !configParam) return null;

  let rawParam = configParam;
  if (rawParam.includes('%')) {
    try { rawParam = decodeURIComponent(rawParam); } catch (_) {}
  }

  if (rawParam.startsWith(COMPRESSED_CONFIG_PREFIX)) {
    const body = rawParam.slice(COMPRESSED_CONFIG_PREFIX.length);
    try {
      const bytes = Buffer.from(body.replace(/-/g, '+').replace(/_/g, '/'), 'base64');
      // maxOutputLength stops oversized or malicious payloads while inflating.
      return inflateRawSync(bytes, { maxOutputLength: maxLength }).toString('utf-8');
    } catch (_) {
      return null;
    }
  }

  // Raw format, decoded exactly as before compression existed.
  const base64 = rawParam.replace(/-/g, '+').replace(/_/g, '/');
  let decodedString = Buffer.from(base64, 'base64').toString('utf-8');
  if (decodedString.includes('%7B') || decodedString.includes('%22')) {
    try { decodedString = decodeURIComponent(decodedString); } catch (_) {}
  }
  return decodedString.length > maxLength ? null : decodedString;
}
