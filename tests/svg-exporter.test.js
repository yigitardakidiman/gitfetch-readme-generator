import test from 'node:test';
import assert from 'node:assert/strict';
import {
  generateSvgCard,
  sanitizeColor,
  sanitizeFontFamily,
  sanitizeTheme
} from '../lib/svg-exporter.js';
import { COLOR_THEMES } from '../lib/presets.js';

test('sanitizeColor accepts valid 3/4/6/8-digit hex and rejects unsafe values', () => {
  assert.equal(sanitizeColor(' #abc ', '#000'), '#abc');
  assert.equal(sanitizeColor('#1234', '#000'), '#1234');
  assert.equal(sanitizeColor('#1e1f29', '#000'), '#1e1f29');
  assert.equal(sanitizeColor('#123456cc', '#000'), '#123456cc');

  assert.equal(sanitizeColor('red', '#000'), '#000');
  assert.equal(sanitizeColor('url(#evil)', '#000'), '#000');
  assert.equal(sanitizeColor('#111; } </style><script>alert(1)</script>', '#000'), '#000');
  assert.equal(sanitizeColor(null, '#000'), '#000');
});

test('sanitizeFontFamily allows valid font stacks and rejects injection or unbalanced quotes', () => {
  const defaultStack = 'Consolas, "Fira Code", Monaco, "Courier New", Courier, monospace';
  assert.equal(sanitizeFontFamily('JetBrains Mono, "Fira Code", monospace'), 'JetBrains Mono, "Fira Code", monospace');
  assert.equal(sanitizeFontFamily('mono;}</style><script>alert(1)</script>', defaultStack), defaultStack);
  assert.equal(sanitizeFontFamily('Consolas, "Fira Code', defaultStack), defaultStack);
  assert.equal(sanitizeFontFamily("Consolas, 'Fira Code", defaultStack), defaultStack);
  assert.equal(sanitizeFontFamily('   ', defaultStack), defaultStack);
  assert.equal(sanitizeFontFamily('a'.repeat(201), defaultStack), defaultStack);
  assert.equal(sanitizeFontFamily(42, defaultStack), defaultStack);
});

test('sanitizeTheme fills missing fields from baseTheme and sanitizes dots', () => {
  const sanitized = sanitizeTheme(
    {
      cardBg: '#101010',
      title: 'not-a-hex',
      dots: ['#111', 'javascript:alert(1)', '#333333']
    },
    COLOR_THEMES.dracula
  );

  assert.equal(sanitized.cardBg, '#101010');
  assert.equal(sanitized.title, COLOR_THEMES.dracula.title);
  assert.equal(sanitized.text, COLOR_THEMES.dracula.text);
  assert.deepEqual(sanitized.dots, ['#111', COLOR_THEMES.dracula.dots[1], '#333333']);
});

test('generateSvgCard blocks XSS/CSS injection, handles prototype keys, and escapes XML', () => {
  const svg = generateSvgCard(
    ['  @@ <tag> & "quote"'],
    ['user@host', '---------', 'Bio: .......... <script> & "hello"', 'plain & line'],
    {
      themeKey: 'constructor',
      customTheme: {
        cardBg: '#000;}</style><script>alert(1)</script>',
        dots: ['evil', '#abc', '#def']
      },
      fontFamily: 'Consolas;}</style><script>alert(1)</script>'
    }
  );

  assert(!svg.includes('<script>'));
  assert(!svg.includes('evil'));
  assert(svg.includes(`.bg { fill: ${COLOR_THEMES.dracula.cardBg};`));
  assert(svg.includes(`fill="${COLOR_THEMES.dracula.dots[0]}"`));
  assert(svg.includes('fill="#abc"'));
  assert(svg.includes('&lt;tag&gt;&#160;&amp;&#160;&quot;quote&quot;'));
  assert(svg.includes('&lt;script&gt;&#160;&amp;&#160;&quot;hello&quot;'));
  assert(!svg.includes('undefined'));
});

test('generateSvgCard handles animation modes and Studio preview freeze/play states', () => {
  const staticPreview = generateSvgCard(['@@'], ['user@host', 'OS: .. Linux'], {
    animateCursor: true,
    animateTypewriter: true,
    isStudioPreview: true,
    previewPlaying: false
  });
  assert(staticPreview.includes('blinking-cursor'));
  assert(!staticPreview.includes('tw-mask'));
  assert(!staticPreview.includes('ascii-line-anim'));

  const playingPreview = generateSvgCard(['@@'], ['user@host', 'OS: .. Linux'], {
    animateCursor: true,
    animateTypewriter: true,
    isStudioPreview: true,
    previewPlaying: true
  });
  assert(playingPreview.includes('tw-mask'));
  assert(playingPreview.includes('typewriterWipe'));
  assert(playingPreview.includes('ascii-line-anim'));

  const fadeSvg = generateSvgCard(['@@'], ['user@host', 'OS: .. Linux'], {
    animateFade: true,
    animateTypewriter: false
  });
  assert(fadeSvg.includes('fade-line'));
  assert(fadeSvg.includes('lineFadeIn'));
});

test('generateSvgCard tolerates null or malformed line inputs', () => {
  const svg = generateSvgCard(null, [null, 123, 'valid@host']);
  assert(svg.startsWith('<svg '));
  assert(svg.endsWith('</svg>'));
  assert(svg.includes('valid@host'));
});
