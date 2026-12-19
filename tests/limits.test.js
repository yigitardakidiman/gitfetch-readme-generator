import assert from 'node:assert/strict';
import test from 'node:test';
import { clampAsciiWidth, limitAsciiLines, limitFields } from '../lib/limits.js';

test('Studio numbers and SVG query strings use the same width range', () => {
  for (const [input, expected] of [[0, 20], [20, 20], [75, 75], [140, 140], [200, 140]]) {
    assert.equal(clampAsciiWidth(input), expected);
    assert.equal(clampAsciiWidth(String(input)), expected);
  }
  assert.equal(clampAsciiWidth(null), 55);
  assert.equal(clampAsciiWidth('invalid'), 55);
});

test('fields retain blank rows and section headers within the card limits', () => {
  const blank = { key: '', value: '' };
  const header = { key: 'SECTION: Links', value: 'Links' };
  const row = { key: 'k'.repeat(121), value: 'v'.repeat(401) };
  const fields = limitFields([blank, header, ...Array(99).fill(row)]);
  assert.equal(fields.length, 100);
  assert.deepEqual(fields.slice(0, 2), [blank, header]);
  assert.deepEqual(fields[99], { key: 'k'.repeat(120), value: 'v'.repeat(400) });
  assert.equal(row.key.length, 121);
});

test('a field ending at the limit keeps only complete characters', () => {
  const key = 'k'.repeat(119);
  const value = 'v'.repeat(398) + '🚀';
  assert.deepEqual(limitFields([{ key: key + '🚀', value }]), [{ key, value }]);
});

test('ASCII text retains indentation and is limited to 200 lines of 250 characters', () => {
  const lines = limitAsciiLines(['  art', ...Array(200).fill('x'.repeat(251))]);
  assert.equal(lines.length, 200);
  assert.equal(lines[0], '  art');
  assert.equal(lines[199], 'x'.repeat(250));
});

test('fields keep Studio row ids and non-array inputs become empty lists', () => {
  assert.deepEqual(limitFields([{ id: 'f_1', key: 'k', value: 'v' }]), [{ id: 'f_1', key: 'k', value: 'v' }]);
  assert.deepEqual(limitFields([{ key: 42, value: null }]), [{ key: '', value: '' }]);
  assert.deepEqual(limitFields('not-an-array'), []);
  assert.deepEqual(limitAsciiLines(undefined), []);
});
