import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildStatsLines,
  mergeSideBySide,
  buildMarkdownCodeBlock,
  buildHtmlPreBlock
} from '../lib/neofetch-builder.js';

test('buildStatsLines formats header, aligned dot leaders, sections, and blank groups', () => {
  const lines = buildStatsLines('alice@github', '------------', [
    {
      name: '',
      fields: [
        { key: 'OS', value: 'Linux' },
        { key: 'Kernel:', value: '6.8.0' },
        { key: '', value: '' },
        { key: 'SECTION: Contact', value: 'Contact' },
        { key: 'Website', value: 'https://alice.dev' },
        { key: '', value: 'Standalone Note' },
        { key: '--- Extra ---', value: '' },
        { key: 'Lang', value: 'JS' }
      ]
    }
  ]);

  assert.equal(lines[0], 'alice@github');
  assert.equal(lines[1], '------------');
  assert.equal(lines[2], 'OS: ........... Linux');
  assert.equal(lines[3], 'Kernel: ....... 6.8.0');
  assert.equal(lines[4], '');
  assert.match(lines[5], /^- Contact -{10,}$/);
  assert.equal(lines[6], '');
  assert.equal(lines[7], 'Website: ...... https://alice.dev');
  assert.equal(lines[8], 'Standalone Note');
  assert.equal(lines[9], '');
  assert.match(lines[10], /^- Extra -{10,}$/);
  assert.equal(lines[11], '');
  assert.equal(lines[12], 'Lang: ......... JS');
});

test('mergeSideBySide strips shared ASCII indentation and aligns unequal heights', () => {
  const ascii = ['    @@  ', '    ####'];
  const stats = ['title', '-----', 'OS: .. Linux'];

  const merged = mergeSideBySide(ascii, stats, 2);
  assert.equal(merged.length, 3);
  // Shared 4-space indent stripped; remaining max width is 4 chars ('####')
  assert.equal(merged[0], '@@    title');
  assert.equal(merged[1], '####  -----');
  assert.equal(merged[2], '      OS: .. Linux');

  const tallerAscii = mergeSideBySide(['  A   ', '  B   ', '  C   '], ['head'], 2);
  assert.equal(tallerAscii.length, 3);
  assert.equal(tallerAscii[0], 'A  head');
  assert.equal(tallerAscii[1], 'B');
  assert.equal(tallerAscii[2], 'C');
});

test('buildMarkdownCodeBlock and buildHtmlPreBlock format and escape output', () => {
  const md = buildMarkdownCodeBlock(['line 1', 'line 2']);
  assert.equal(md, '```text\nline 1\nline 2\n```');

  const pre = buildHtmlPreBlock(['a & b < c > d'], 12);
  assert.match(pre, /^<pre style="font-size: 12px;/);
  assert(pre.includes('a &amp; b &lt; c &gt; d'));
  assert(pre.endsWith('</pre>'));
});
