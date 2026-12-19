import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ensureFieldIds,
  stripFieldIds,
  sanitizeStudioConfig
} from '../lib/studio-config.js';

test('ensureFieldIds assigns deterministic or unique IDs and stripFieldIds removes them', () => {
  const deterministic = ensureFieldIds(
    [
      { key: 'OS', value: 'Linux' },
      null,
      { id: 'keep-me', key: 'IDE', value: 123 }
    ],
    'init'
  );

  assert.equal(deterministic.length, 2);
  assert.deepEqual(deterministic[0], { id: 'init-0', key: 'OS', value: 'Linux' });
  assert.deepEqual(deterministic[1], { id: 'keep-me', key: 'IDE', value: '' });

  const unique = ensureFieldIds([{ key: 'A', value: '1' }, { key: 'B', value: '2' }]);
  assert.equal(unique.length, 2);
  assert.notEqual(unique[0].id, unique[1].id);

  assert.deepEqual(stripFieldIds(deterministic), [
    { key: 'OS', value: 'Linux' },
    { key: 'IDE', value: '' }
  ]);
});

test('sanitizeStudioConfig rejects invalid payloads and strips unknown keys', () => {
  assert.equal(sanitizeStudioConfig(null), null);
  assert.equal(sanitizeStudioConfig([]), null);
  assert.equal(sanitizeStudioConfig('hello'), null);
  assert.equal(sanitizeStudioConfig({}), null);
  assert.equal(sanitizeStudioConfig({ unknownKey: 'evil', extra: 123 }), null);
});

test('sanitizeStudioConfig validates, clamps, and sanitizes Studio config fields', () => {
  const result = sanitizeStudioConfig({
    headerTitle: 'alice@dev\n<extra>',
    headerSeparator: '===\r\n===',
    animateCursor: true,
    animateTypewriter: 'yes', // non-boolean ignored
    themeKey: 'constructor', // prototype key rejected
    charSetKey: 'blocks',
    activeAsciiPreset: 'octocat',
    asciiWidth: 999,
    customFontSize: 2,
    contrast: -5,
    edgeSharpen: 4,
    bgThreshold: 150,
    customTheme: {
      cardBg: ' #123456 ',
      title: 'red', // invalid color skipped
      dots: ['#111', '#222', '#333']
    },
    fields: [
      { key: 'OS\nLine', value: 'Linux\r\nArch' },
      'invalid-row'
    ],
    asciiLines: ['line1\n', 'line2\r'],
    maliciousExtra: 'dropped'
  });

  assert.ok(result);
  const { statePatch, asciiLines } = result;

  assert.equal(statePatch.headerTitle, 'alice@dev <extra>');
  assert.equal(statePatch.headerSeparator, '===  ===');
  assert.equal(statePatch.animateCursor, true);
  assert.equal('animateTypewriter' in statePatch, false);
  assert.equal('themeKey' in statePatch, false);
  assert.equal(statePatch.charSetKey, 'blocks');
  assert.equal(statePatch.activeAsciiPreset, 'octocat');
  assert.equal(statePatch.asciiWidth, 140);
  assert.equal(statePatch.customFontSize, 4);
  assert.equal(statePatch.contrast, 0.3);
  assert.equal(statePatch.edgeSharpen, 1);
  assert.equal(statePatch.bgThreshold, 100);
  assert.equal('maliciousExtra' in statePatch, false);

  assert.deepEqual(statePatch.customTheme, {
    cardBg: '#123456',
    dots: ['#111', '#222', '#333']
  });

  assert.equal(statePatch.fields.length, 1);
  assert.equal(statePatch.fields[0].key, 'OS Line');
  assert.equal(statePatch.fields[0].value, 'Linux  Arch');
  assert.equal(typeof statePatch.fields[0].id, 'string');

  assert.deepEqual(asciiLines, ['line1', 'line2']);
});
