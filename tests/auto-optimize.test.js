import test from 'node:test';
import assert from 'node:assert/strict';
import {
  analyzeImageForAscii,
  rgbaToAscii
} from '../lib/ascii-engine.js';
import { sanitizeStudioConfig } from '../lib/studio-config.js';

function countNonSpace(lines) {
  let count = 0;
  for (const line of lines) {
    for (let i = 0; i < line.length; i++) {
      if (line[i] !== ' ') count++;
    }
  }
  return count;
}

test('flood-fill background removal clears dark #12161f background while preserving disconnected dark eyes inside portrait', () => {
  const w = 60;
  const h = 60;
  const rgba = new Uint8ClampedArray(w * h * 4);
  const bg = { r: 0x12, g: 0x16, b: 0x1f }; // #12161f
  const cx = 30;
  const cy = 30;
  const radius = 18;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const dist = Math.hypot(x - cx, y - cy);

      if (dist > radius) {
        rgba[idx] = bg.r;
        rgba[idx + 1] = bg.g;
        rgba[idx + 2] = bg.b;
        rgba[idx + 3] = 255;
        continue;
      }

      // Interior dark eyes matching #12161f, completely surrounded by midtone face
      const inLeftEye = Math.hypot(x - 24, y - 26) <= 3.2;
      const inRightEye = Math.hypot(x - 36, y - 26) <= 3.2;
      if (inLeftEye || inRightEye) {
        rgba[idx] = bg.r;
        rgba[idx + 1] = bg.g;
        rgba[idx + 2] = bg.b;
        rgba[idx + 3] = 255;
      } else {
        const shade = Math.round(165 - dist * 2);
        rgba[idx] = shade;
        rgba[idx + 1] = shade;
        rgba[idx + 2] = shade;
        rgba[idx + 3] = 255;
      }
    }
  }

  const lines = rgbaToAscii(rgba, w, h, {
    width: 30,
    aspectRatio: 1,
    edgeSharpen: 0,
    bgThreshold: 0,
    charSetKey: 'standard'
  });

  assert.equal(lines.length, 30);
  // Outer corners and top/bottom border rows are cleared to spaces
  assert.equal(lines[0][0], ' ');
  assert.equal(lines[0][29], ' ');
  assert.equal(lines[29][0], ' ');
  assert.equal(lines[29][29], ' ');
  assert.equal(lines[0].trim(), '');
  assert.equal(lines[29].trim(), '');

  // Interior dark eyes at y=13, x=12 and x=18 (scaled 60 -> 30) must NOT be erased to spaces
  const eyeRow = lines[13];
  assert.notEqual(eyeRow[12], ' ', 'Left dark eye inside face must not be erased');
  assert.notEqual(eyeRow[18], ' ', 'Right dark eye inside face must not be erased');
  assert(
    ['@', '%', '#'].includes(eyeRow[12]),
    `Expected dense dark glyph for left eye, got "${eyeRow[12]}"`
  );
});

test('autoCrop: true enlarges a small centered subject compared to autoCrop: false', () => {
  const w = 80;
  const h = 80;
  const rgba = new Uint8ClampedArray(w * h * 4);

  // Small centered 26x26 subject (~10.5% of image area) on solid white background
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const inSubject = x >= 27 && x < 53 && y >= 27 && y < 53;
      const c = inSubject ? 35 : 255;
      rgba[idx] = c;
      rgba[idx + 1] = c;
      rgba[idx + 2] = c;
      rgba[idx + 3] = 255;
    }
  }

  const uncroppedLines = rgbaToAscii(rgba, w, h, {
    width: 40,
    aspectRatio: 0.5,
    autoCrop: false,
    edgeSharpen: 0
  });

  const croppedLines = rgbaToAscii(rgba, w, h, {
    width: 40,
    aspectRatio: 0.5,
    autoCrop: true,
    edgeSharpen: 0
  });

  const uncroppedInk = countNonSpace(uncroppedLines);
  const croppedInk = countNonSpace(croppedLines);

  assert(uncroppedInk > 0, 'Uncropped output should contain foreground glyphs');
  assert(
    croppedInk > uncroppedInk * 2.5,
    `Expected autoCrop: true to significantly enlarge subject (${croppedInk} vs ${uncroppedInk})`
  );
});

test('percentile + auto-exposure rescues a low-contrast dark portrait (luma 20..70 with single 0 and 255 outlier pixels)', () => {
  const w = 24;
  const h = 24;
  const rgba = new Uint8ClampedArray(w * h * 4);

  // Fill with transparent border and interior dark portrait gradient 20..70
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      if (x === 0 || y === 0 || x === w - 1 || y === h - 1) {
        rgba[idx + 3] = 0;
        continue;
      }
      const t = (x - 1) / (w - 3);
      const luma = Math.round(20 + t * 50); // 20..70
      rgba[idx] = luma;
      rgba[idx + 1] = luma;
      rgba[idx + 2] = luma;
      rgba[idx + 3] = 255;
    }
  }

  // Inject single black (0) and single white (255) outlier pixels in foreground
  const blackIdx = (2 * w + 2) * 4;
  rgba[blackIdx] = 0;
  rgba[blackIdx + 1] = 0;
  rgba[blackIdx + 2] = 0;
  rgba[blackIdx + 3] = 255;

  const whiteIdx = (2 * w + (w - 3)) * 4;
  rgba[whiteIdx] = 255;
  rgba[whiteIdx + 1] = 255;
  rgba[whiteIdx + 2] = 255;
  rgba[whiteIdx + 3] = 255;

  const rescued = rgbaToAscii(rgba, w, h, {
    width: 24,
    aspectRatio: 1,
    autoEnhance: true,
    contrast: 1.0,
    edgeSharpen: 0,
    charSetKey: 'standard'
  });

  const rawUnstretched = rgbaToAscii(rgba, w, h, {
    width: 24,
    aspectRatio: 1,
    autoEnhance: false,
    contrast: 1.0,
    edgeSharpen: 0,
    charSetKey: 'standard'
  });

  const midRowRescued = rescued[12].slice(1, 23);
  const midRowRaw = rawUnstretched[12].slice(1, 23);
  const distinctRescued = new Set([...midRowRescued]).size;
  const distinctRaw = new Set([...midRowRaw]).size;

  // Without percentile stretch, 20..70 spans only ~2 dark glyphs; with rescue it spans almost the full ramp
  assert(
    distinctRescued >= 6 && distinctRescued > distinctRaw,
    `Expected broad tonal spread after percentile rescue (got ${distinctRescued} distinct chars: "${midRowRescued}" vs raw "${midRowRaw}")`
  );
  // Brightest non-outlier side of portrait (luma 70) should lift into light glyphs (-, :, .)
  assert(
    ['-', ':', '.', ' '].includes(midRowRescued[midRowRescued.length - 1]),
    `Expected bright end of dark portrait to lift into light glyph, got "${midRowRescued[midRowRescued.length - 1]}"`
  );
});

test('analyzeImageForAscii classifies dark-portrait, bright-portrait, balanced portrait, and logo with zero emojis', () => {
  const emojiRegex = /\p{Extended_Pictographic}/u;
  const w = 64;
  const h = 64;

  // 1. Dark portrait: continuous radial/vertical tones in 25..80 on transparent background
  const darkRgba = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const dist = Math.hypot(x - 32, y - 32);
      if (dist > 24) continue;
      const lum = Math.round(25 + (1 - dist / 24) * 45 + ((x % 7) - 3) * 2);
      darkRgba[idx] = lum;
      darkRgba[idx + 1] = lum;
      darkRgba[idx + 2] = lum;
      darkRgba[idx + 3] = 255;
    }
  }
  const darkRes = analyzeImageForAscii(darkRgba, w, h);
  assert.equal(darkRes.kind, 'dark-portrait');
  assert.equal(darkRes.label, 'Low-Light Portrait');
  assert.equal(emojiRegex.test(darkRes.label), false);
  assert(darkRes.params.brightness > 0);
  assert.equal(darkRes.params.autoCrop, true);

  // 2. Bright portrait: continuous tones in 180..245 on transparent background
  const brightRgba = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const dist = Math.hypot(x - 32, y - 32);
      if (dist > 24) continue;
      const lum = Math.round(180 + (1 - dist / 24) * 58 + ((y % 5) - 2) * 2);
      brightRgba[idx] = lum;
      brightRgba[idx + 1] = lum;
      brightRgba[idx + 2] = lum;
      brightRgba[idx + 3] = 255;
    }
  }
  const brightRes = analyzeImageForAscii(brightRgba, w, h);
  assert.equal(brightRes.kind, 'bright-portrait');
  assert.equal(brightRes.label, 'High-Key Portrait');
  assert.equal(emojiRegex.test(brightRes.label), false);
  assert(brightRes.params.brightness < 0);

  // 3. Flat two-color icon: dark badge + bright inner glyph on white background
  const logoRgba = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const inBadge = x >= 12 && x < 52 && y >= 12 && y < 52;
      const inGlyph = x >= 24 && x < 40 && y >= 20 && y < 44;
      if (!inBadge) {
        logoRgba[idx] = 255;
        logoRgba[idx + 1] = 255;
        logoRgba[idx + 2] = 255;
      } else if (inGlyph) {
        logoRgba[idx] = 56;
        logoRgba[idx + 1] = 189;
        logoRgba[idx + 2] = 248;
      } else {
        logoRgba[idx] = 20;
        logoRgba[idx + 1] = 28;
        logoRgba[idx + 2] = 46;
      }
      logoRgba[idx + 3] = 255;
    }
  }
  const logoRes = analyzeImageForAscii(logoRgba, w, h);
  assert.equal(logoRes.kind, 'logo');
  assert.equal(logoRes.label, 'Crisp Logo / Illustration');
  assert.equal(emojiRegex.test(logoRes.label), false);
  assert.equal(logoRes.params.charSetKey, 'standard');

  // 4. Balanced portrait: continuous tones in 55..205
  const balancedRgba = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const dist = Math.hypot(x - 32, y - 32);
      if (dist > 24) continue;
      const lum = Math.round(55 + (1 - dist / 24) * 145 + ((x % 5) - 2) * 3);
      balancedRgba[idx] = lum;
      balancedRgba[idx + 1] = lum;
      balancedRgba[idx + 2] = lum;
      balancedRgba[idx + 3] = 255;
    }
  }
  const balancedRes = analyzeImageForAscii(balancedRgba, w, h);
  assert.equal(balancedRes.kind, 'portrait');
  assert.equal(balancedRes.label, 'Balanced Portrait');
  assert.equal(emojiRegex.test(balancedRes.label), false);
});

test('sanitizeStudioConfig persists autoCrop boolean and clamps numeric brightness', () => {
  const valid = sanitizeStudioConfig({
    autoCrop: false,
    brightness: 35
  });
  assert.ok(valid);
  assert.equal(valid.statePatch.autoCrop, false);
  assert.equal(valid.statePatch.brightness, 35);

  const clampedHigh = sanitizeStudioConfig({
    autoCrop: true,
    brightness: 240
  });
  assert.equal(clampedHigh.statePatch.autoCrop, true);
  assert.equal(clampedHigh.statePatch.brightness, 100);

  const clampedLow = sanitizeStudioConfig({
    autoCrop: 'not-a-bool',
    brightness: -180
  });
  assert.equal('autoCrop' in clampedLow.statePatch, false);
  assert.equal(clampedLow.statePatch.brightness, -100);
});
