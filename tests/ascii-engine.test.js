import test from 'node:test';
import assert from 'node:assert/strict';
import { PRESET_ASCII_LIBRARY } from '../lib/ascii-presets.js';
import { CHAR_SETS, getDefaultAsciiAvatar, rgbaToAscii } from '../lib/ascii-engine.js';

test('PRESET_ASCII_LIBRARY and default avatar contain clean single-line ASCII rows', () => {
  const defaultLines = getDefaultAsciiAvatar();
  assert(Array.isArray(defaultLines) && defaultLines.length > 0);

  for (const [key, preset] of Object.entries(PRESET_ASCII_LIBRARY)) {
    assert(Array.isArray(preset.lines) && preset.lines.length > 0, `${key} should have lines`);
    for (const line of preset.lines) {
      assert.equal(typeof line, 'string');
      assert(!line.includes('\n') && !line.includes('\r'), `${key} line must not contain newline`);
    }
  }
});

test('rgbaToAscii returns empty array on invalid dimensions or missing buffer', () => {
  assert.deepEqual(rgbaToAscii(null, 10, 10), []);
  assert.deepEqual(rgbaToAscii(new Uint8ClampedArray(4), 0, 10), []);
  assert.deepEqual(rgbaToAscii(new Uint8ClampedArray(4), 10, 0), []);
  assert.deepEqual(rgbaToAscii(new Uint8ClampedArray(400), 10, 10, { width: 0 }), []);
});

test('rgbaToAscii removes light corner background, respects alpha, and preserves foreground square', () => {
  const w = 40;
  const h = 40;
  const rgba = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const inSquare = x >= 12 && x < 28 && y >= 12 && y < 28;
      const c = inSquare ? 0 : 255;
      rgba[idx] = c;
      rgba[idx + 1] = c;
      rgba[idx + 2] = c;
      rgba[idx + 3] = 255;
    }
  }

  const lines = rgbaToAscii(rgba, w, h, { width: 20, aspectRatio: 0.5 });
  assert.equal(lines.length, 10);
  assert.equal(lines[0].trim(), '');
  assert.equal(lines[lines.length - 1].trim(), '');
  assert(lines.slice(3, 7).join('').trim().length > 0);

  // Transparent pixels always render as spaces
  const transparent = new Uint8ClampedArray(10 * 10 * 4);
  const tLines = rgbaToAscii(transparent, 10, 10, { width: 5, aspectRatio: 1 });
  assert.equal(tLines.length, 5);
  assert.equal(tLines.join('').trim(), '');
});

test('rgbaToAscii uses box downsampling averaging instead of nearest-neighbor', () => {
  const w = 20;
  const h = 20;
  const rgba = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const isTopLeft = x % 2 === 0 && y % 2 === 0;
      const c = isTopLeft ? 255 : 0;
      rgba[idx] = c;
      rgba[idx + 1] = c;
      rgba[idx + 2] = c;
      rgba[idx + 3] = 255;
    }
  }

  const lines = rgbaToAscii(rgba, w, h, {
    width: 10,
    aspectRatio: 1,
    contrast: 1.0,
    autoEnhance: false,
    edgeSharpen: 0,
    charSetKey: 'standard'
  });

  assert.equal(lines.length, 10);
  for (const line of lines) {
    assert.equal(line, '#'.repeat(10));
  }
});

test('rgbaToAscii supports invert, bgThreshold, dither, brightness, and Sobel edge glyphs', () => {
  const w = 20;
  const h = 20;
  const splitRgba = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const c = x < 10 ? 0 : 240;
      splitRgba[idx] = c;
      splitRgba[idx + 1] = c;
      splitRgba[idx + 2] = c;
      splitRgba[idx + 3] = 255;
    }
  }

  const edgeLines = rgbaToAscii(splitRgba, w, h, {
    width: 20,
    aspectRatio: 1,
    autoEnhance: false,
    edgeSharpen: 0.9,
    contrast: 1.0
  });
  assert(edgeLines.slice(1, 19).some((row) => row.includes('|')));

  const inverted = rgbaToAscii(splitRgba, w, h, {
    width: 10,
    aspectRatio: 1,
    invert: true,
    dither: true,
    bgThreshold: 20,
    brightness: -10,
    charSetKey: 'blocks'
  });
  assert.equal(inverted.length, 10);
  const allowedChars = new Set([...CHAR_SETS.blocks, '|', '-', '/', '\\', ' ']);
  for (const line of inverted) {
    assert.equal(line.length, 10);
    for (const ch of line) {
      assert(allowedChars.has(ch), `Unexpected char "${ch}"`);
    }
  }
});
