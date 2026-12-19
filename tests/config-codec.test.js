import assert from 'node:assert/strict';
import test from 'node:test';
import { deflateRawSync } from 'node:zlib';
import {
  COMPRESSED_CONFIG_PREFIX,
  encodeConfig,
  encodeConfigRaw
} from '../lib/config-codec.js';
import { decodeConfigParam } from '../lib/config-decode.js';

const MAX = 65536;

const sampleConfig = {
  asciiLines: Array.from({ length: 30 }, (_, i) => `${' '.repeat(i % 7)}@@%%##**++==--::..  ${'#'.repeat(30)}`),
  fields: [
    { key: 'OS', value: 'GitHub ✨' },
    { key: 'SECTION: Links', value: 'Links' }
  ],
  headerTitle: 'octocat@github',
  headerSeparator: '--------------',
  customTheme: null
};

// Exactly how Studio built `config` before compression existed.
function legacyEncode(obj) {
  return Buffer.from(JSON.stringify(obj), 'utf8')
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

test('URLs made before compression still decode to the same config', () => {
  const legacy = legacyEncode(sampleConfig);
  assert.deepEqual(JSON.parse(decodeConfigParam(legacy, MAX)), sampleConfig);
  // Studio wrapped it in encodeURIComponent; a percent-encoded copy must work too.
  assert.deepEqual(JSON.parse(decodeConfigParam(encodeURIComponent(legacy), MAX)), sampleConfig);
  // The raw encoder is byte-for-byte the old one.
  assert.equal(encodeConfigRaw(sampleConfig), legacy);
});

test('compressed configs are shorter and decode to the same config', async () => {
  const encoded = await encodeConfig(sampleConfig);
  assert.ok(encoded.startsWith(COMPRESSED_CONFIG_PREFIX));
  assert.ok(encoded.length < encodeConfigRaw(sampleConfig).length);
  assert.deepEqual(JSON.parse(decodeConfigParam(encoded, MAX)), sampleConfig);
  assert.equal(encodeURIComponent(encoded), encoded);
});

test('tiny configs stay raw when compression would not help', async () => {
  assert.equal(await encodeConfig({}), encodeConfigRaw({}));
});

test('a raw config can never look compressed', () => {
  assert.ok(!/^[A-Za-z0-9_-]*$/.test(COMPRESSED_CONFIG_PREFIX));
});

test('oversized or broken compressed configs are rejected', () => {
  const bomb = COMPRESSED_CONFIG_PREFIX + deflateRawSync(Buffer.alloc(MAX + 1, 32)).toString('base64url');
  assert.equal(decodeConfigParam(bomb, MAX), null);
  assert.equal(decodeConfigParam(`${COMPRESSED_CONFIG_PREFIX}not-deflate`, MAX), null);
  assert.equal(decodeConfigParam(legacyEncode({ s: 'x'.repeat(MAX) }), MAX), null);
  assert.equal(decodeConfigParam('', MAX), null);
});
