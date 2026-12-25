import test from 'node:test';
import assert from 'node:assert/strict';
import { buildTerminalCardHtml, buildTerminalCardSlices } from '../lib/terminal-card.js';

const script = [
  '$ ls projects/',
  'Some text',
  '[One](https://example.com/1) :: first',
  '[Two](https://example.com/2) :: second',
  '',
  '$ cat contact.txt',
  'Email :: [me@example.com](mailto:me@example.com)'
].join('\n');

const viewBox = (svg) => svg.match(/viewBox="0 ([\d.]+) ([\d.]+) ([\d.]+)"/).slice(1).map(Number);

test('buildTerminalCardSlices gives every linked line its own slice', () => {
  const slices = buildTerminalCardSlices(script, { themeKey: 'cyberpunk' });
  assert.deepEqual(
    slices.map((slice) => slice.href),
    [null, 'https://example.com/1', 'https://example.com/2', null, 'mailto:me@example.com', null]
  );
  assert.equal(slices[1].alt, 'One: first');
});

test('slices cover the whole card without gaps or overlaps', () => {
  for (const input of [script, '[Only](https://example.com)', 'plain text']) {
    const slices = buildTerminalCardSlices(input);
    let expectedTop = 0;
    for (const { svg } of slices) {
      const [top, width, height] = viewBox(svg);
      assert.equal(top, expectedTop);
      assert.ok(width > 0 && height > 0);
      expectedTop += height;
    }
    assert.equal(expectedTop, Number(slices[0].svg.match(/height="([\d.]+)" rx=/)[1]) + 1);
  }
});

test('the card widens for long lines and escapes markup', () => {
  const [slice] = buildTerminalCardSlices(`${'x'.repeat(150)} <script>"&`, { title: '<b>' });
  assert.ok(viewBox(slice.svg)[1] > 913);
  assert.ok(!slice.svg.includes('<script>') && !slice.svg.includes('<b>'));
});

test('unknown and custom themes fall back to safe colors', () => {
  const svg = (options) => buildTerminalCardSlices('$ hi', options)[0].svg;
  assert.equal(svg({ themeKey: 'constructor' }), svg({ themeKey: 'dracula' }));
  assert.ok(!svg({ customTheme: { title: 'red" onload="x' } }).includes('onload'));
});

test('buildTerminalCardHtml links only the linked slices', () => {
  const slices = buildTerminalCardSlices(script);
  const html = buildTerminalCardHtml(slices, slices.map((_, i) => `card/${i}.svg`));
  assert.equal(html.match(/<img /g).length, slices.length);
  assert.equal(html.match(/<a /g).length, 3);
  assert.ok(html.includes('<a href="https://example.com/1"><img align="right" width="100%" src="card/1.svg" alt="One: first"></a>'));
  assert.equal(buildTerminalCardHtml([], []), '');
});

test('animateTypewriter types the lines in order across slices', () => {
  const plain = buildTerminalCardSlices(script).map((slice) => slice.svg).join('');
  assert.ok(!plain.includes('animation'));

  const slices = buildTerminalCardSlices(script, { animateTypewriter: true });
  const delays = [...slices.map((slice) => slice.svg).join('').matchAll(/animation-delay:([\d.]+)s/g)].map(
    (match) => Number(match[1])
  );
  assert.equal(delays.length, script.split('\n').filter(Boolean).length);
  for (let i = 1; i < delays.length; i++) assert.equal((delays[i] - delays[i - 1]).toFixed(2), '0.16');
  for (const { svg } of slices) {
    assert.equal(svg.includes('class="mask"'), svg.includes('prefers-reduced-motion'));
  }
});
