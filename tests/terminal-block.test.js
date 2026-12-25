import test from 'node:test';
import assert from 'node:assert/strict';
import { buildTerminalBlock, createTerminalScript } from '../lib/terminal-block.js';
import { TERMINAL_BLOCK_LIMIT } from '../lib/limits.js';
import { sanitizeStudioConfig } from '../lib/studio-config.js';

const textOf = (html) => html.replace(/<[^>]+>/g, '').trim().split('\n');

test('buildTerminalBlock renders commands, text and aligned rows with links', () => {
  const html = buildTerminalBlock(
    [
      '$ whoami',
      'Yiğit, student',
      '',
      '$ ls projects/',
      '[GitFetch](https://example.com/a) :: cards ([try it](https://example.com/b))',
      '[Embedded Lab](https://example.com/c) :: projects'
    ].join('\n')
  );

  assert.equal(
    html,
    [
      '<pre>',
      '<b>$ whoami</b>',
      'Yiğit, student',
      '',
      '<b>$ ls projects/</b>',
      '<a href="https://example.com/a">GitFetch</a> ....... cards (<a href="https://example.com/b">try it</a>)',
      '<a href="https://example.com/c">Embedded Lab</a> ... projects',
      '</pre>'
    ].join('\n')
  );
});

test('buildTerminalBlock aligns linked and plain names across sections by visible width', () => {
  const lines = textOf(
    buildTerminalBlock('[Ağ 🚀](https://example.com) :: X\n\n$ cat contact.txt\nWebsite :: X\nE :: X')
  ).filter((line) => line.endsWith('X'));
  assert.equal(lines.length, 3);
  assert.equal(new Set(lines.map((line) => [...line].length)).size, 1);
});

test('buildTerminalBlock escapes HTML and never links unsafe URLs', () => {
  const html = buildTerminalBlock(
    [
      '<script>alert(1)</script> & "quotes"',
      '[bad](javascript:alert) :: [data](data:text/html,x)',
      '[attr](https://example.com/"onclick=x)',
      '[query](https://example.com/?a=1&b=2)',
      '[mail](mailto:me@example.com)'
    ].join('\n')
  );
  assert.ok(html.includes('&lt;script&gt;alert(1)&lt;/script&gt; &amp; &quot;quotes&quot;'));
  assert.deepEqual([...html.matchAll(/href="([^"]*)"/g)].map((m) => m[1]), [
    'https://example.com/?a=1&amp;b=2',
    'mailto:me@example.com'
  ]);
});

test('buildTerminalBlock normalizes line endings, limits input and handles empty values', () => {
  assert.equal(buildTerminalBlock('\r\n$ a\r\nb\r\n\r\n'), '<pre>\n<b>$ a</b>\nb\n</pre>');
  assert.equal(buildTerminalBlock('x'.repeat(TERMINAL_BLOCK_LIMIT + 50)).length, TERMINAL_BLOCK_LIMIT + 13);
  for (const value of ['', '  \n ', null, undefined, 42]) assert.equal(buildTerminalBlock(value), '');
});

test('createTerminalScript fills the contact section from Studio links', () => {
  const script = createTerminalScript([
    { key: 'OS', value: 'Linux' },
    { key: 'Website', value: 'https://www.example.com/' },
    { key: 'Email', value: 'me@example.com' }
  ]);
  assert.ok(
    script.endsWith(
      '$ cat contact.txt\nWebsite :: [example.com](https://www.example.com/)\nEmail :: [me@example.com](mailto:me@example.com)'
    )
  );
  assert.ok(!createTerminalScript([]).includes('contact.txt'));
});

test('sanitizeStudioConfig keeps a bounded terminal script', () => {
  const { statePatch } = sanitizeStudioConfig({ terminalScript: 'a\r\nb'.padEnd(5000, 'x') });
  assert.ok(statePatch.terminalScript.startsWith('a\nb'));
  assert.equal(statePatch.terminalScript.length, TERMINAL_BLOCK_LIMIT);
  assert.equal(sanitizeStudioConfig({ terminalScript: 7 }), null);
});
