import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractClickableLinks,
  generateLinkBadgeSvg,
  buildLinkBadgeUrl,
  buildReadmeEmbedSnippet
} from '../lib/link-dock.js';
import { COLOR_THEMES, PRESETS } from '../lib/presets.js';
import { sanitizeStudioConfig } from '../lib/studio-config.js';
import { GET as getBadgeRoute } from '../app/api/badge/route.js';

test('extractClickableLinks extracts supported web, email, and social links and skips headers/blanks', () => {
  const fields = [
    { key: '', value: '' },
    { key: 'SECTION: Contact', value: 'https://should-be-skipped.example' },
    { key: '--- Socials ---', value: 'https://also-skipped.example' },
    { key: 'OS', value: 'Arch Linux' },
    { key: 'Website:', value: 'https://alice.dev/portfolio?ref=gh' },
    { key: '', value: 'http://blog.alice.dev' },
    { key: 'Email.Personal', value: 'alice@example.com' },
    { key: 'Reach Me', value: 'hello@alice.dev' },
    { key: 'LinkedIn', value: 'alice-dev' },
    { key: 'Twitter/X', value: '@alice_dev' },
    { key: 'Instagram', value: '@alice.codes' },
    { key: 'GitHub', value: '@alice-gh' },
    { key: 'YouTube', value: '@AliceCodes' }
  ];

  const links = extractClickableLinks(fields, 12);

  assert.deepEqual(links, [
    {
      id: 'web-0',
      label: 'Website',
      href: 'https://alice.dev/portfolio?ref=gh',
      kind: 'web'
    },
    {
      id: 'web-1',
      label: 'Website',
      href: 'http://blog.alice.dev',
      kind: 'web'
    },
    {
      id: 'email-2',
      label: 'Email.Personal',
      href: 'mailto:alice@example.com',
      kind: 'email'
    },
    {
      id: 'email-3',
      label: 'Reach Me',
      href: 'mailto:hello@alice.dev',
      kind: 'email'
    },
    {
      id: 'linkedin-4',
      label: 'LinkedIn',
      href: 'https://www.linkedin.com/in/alice-dev',
      kind: 'linkedin'
    },
    {
      id: 'twitter-5',
      label: 'Twitter/X',
      href: 'https://x.com/alice_dev',
      kind: 'twitter'
    },
    {
      id: 'instagram-6',
      label: 'Instagram',
      href: 'https://instagram.com/alice.codes',
      kind: 'instagram'
    },
    {
      id: 'github-7',
      label: 'GitHub',
      href: 'https://github.com/alice-gh',
      kind: 'github'
    },
    {
      id: 'youtube-8',
      label: 'YouTube',
      href: 'https://youtube.com/@AliceCodes',
      kind: 'youtube'
    }
  ]);
});

test('extractClickableLinks handles LinkedIn /in/ paths, explicit social URLs, mailto:, and label truncation', () => {
  const fields = [
    { key: 'LinkedIn Profile', value: '/in/jane-doe' },
    { key: 'LinkedIn Alt', value: 'in/john_smith' },
    { key: 'X', value: 'https://x.com/explicit_handle' },
    { key: 'GitHub', value: 'https://github.com/octocat' },
    { key: 'Instagram', value: 'https://instagram.com/insta_user' },
    { key: 'YouTube', value: 'https://youtube.com/@yt_creator' },
    { key: 'Support Email:', value: 'mailto:support@example.org' },
    { key: 'A Very Long Portfolio Website Label Name:', value: 'https://long-label.dev' }
  ];

  const links = extractClickableLinks(fields, 10);
  assert.equal(links.length, 8);
  assert.equal(links[0].href, 'https://www.linkedin.com/in/jane-doe');
  assert.equal(links[0].kind, 'linkedin');
  assert.equal(links[1].href, 'https://www.linkedin.com/in/john_smith');
  assert.equal(links[2].href, 'https://x.com/explicit_handle');
  assert.equal(links[2].kind, 'twitter');
  assert.equal(links[3].kind, 'github');
  assert.equal(links[4].kind, 'instagram');
  assert.equal(links[5].kind, 'youtube');
  assert.equal(links[6].href, 'mailto:support@example.org');
  assert.equal(links[6].label, 'Support Email');
  assert.equal(links[7].label.length <= 24, true);
  assert.equal(links[7].label, 'A Very Long Portfolio We');
});

test('extractClickableLinks strictly rejects unsafe schemes, injection characters, whitespace, and bad handles', () => {
  const unsafeFields = [
    { key: 'Website', value: 'javascript:alert(1)' },
    { key: 'Website', value: 'JAVASCRIPT:alert(1)' },
    { key: 'Website', value: 'data:text/html,<script>alert(1)</script>' },
    { key: 'Website', value: 'vbscript:msgbox(1)' },
    { key: 'Website', value: 'https://evil.com/<script>' },
    { key: 'Website', value: 'https://evil.com/"onclick="alert(1)' },
    { key: 'Website', value: 'https://evil.com/has space' },
    { key: 'Website', value: 'https://' },
    { key: 'Email', value: 'javascript:alert(1)' },
    { key: 'Email', value: 'javascript:foo@bar.com' },
    { key: 'Email', value: 'user@example.com<script>' },
    { key: 'Email', value: 'mailto:bad@example.com"onclick=1' },
    { key: 'LinkedIn', value: 'in/bad slug' },
    { key: 'LinkedIn', value: 'in/bad<script>' },
    { key: 'Twitter', value: '@bad-handle-with-hyphen' },
    { key: 'Instagram', value: '@bad/slash' },
    { key: 'GitHub', value: 'bad.dot.handle' },
    { key: 'YouTube', value: 'bad handle' },
    { key: 'Lines of Code on GitHub', value: '215,430 (287,600++, 72,170--)' },
    { key: 'Linux', value: 'archlinux' },
    null,
    'invalid'
  ];

  assert.deepEqual(extractClickableLinks(unsafeFields), []);
  assert.deepEqual(extractClickableLinks(null), []);
  assert.deepEqual(extractClickableLinks([{ key: 'Website', value: 'https://ok.dev' }], 0), []);
});

test('extractClickableLinks deduplicates case-insensitively and respects maxLinks cap', () => {
  const fields = [
    { key: 'Site 1', value: 'https://Example.com/Profile' },
    { key: 'Site 2', value: 'HTTPS://example.com/profile' },
    { key: 'Email 1', value: 'Dev@Example.com' },
    { key: 'Email 2', value: 'dev@example.com' },
    { key: 'Site 3', value: 'https://third.dev' },
    { key: 'Site 4', value: 'https://fourth.dev' }
  ];

  const deduped = extractClickableLinks(fields, 3);
  assert.equal(deduped.length, 3);
  assert.deepEqual(
    deduped.map((l) => l.href),
    ['https://Example.com/Profile', 'mailto:Dev@Example.com', 'https://third.dev']
  );

  // Also verify default neofetch preset produces clean clickable links
  const presetLinks = extractClickableLinks(PRESETS.neofetch.sections[0].fields);
  assert.equal(presetLinks.length >= 4, true);
  assert.ok(presetLinks.some((l) => l.href === 'https://your-website.dev'));
  assert.ok(presetLinks.some((l) => l.href === 'mailto:your-email@gmail.com'));
  assert.ok(presetLinks.some((l) => l.href === 'https://www.linkedin.com/in/your-linkedin'));
});

test('generateLinkBadgeSvg renders terminal badge with theme palette, safe fallback, and XSS escaping', () => {
  const svg = generateLinkBadgeSvg({
    label: 'Website',
    themeKey: 'tokyonight'
  });

  assert.ok(svg.startsWith('<svg '));
  assert.ok(svg.endsWith('</svg>'));
  assert.ok(svg.includes('height="30"'));
  assert.ok(svg.includes('rx="6"'));
  assert.ok(svg.includes('stroke-opacity="0.75"'));
  assert.ok(svg.includes(`fill="${COLOR_THEMES.tokyonight.cardBg}"`));
  assert.ok(svg.includes(`stroke="${COLOR_THEMES.tokyonight.separator}"`));
  assert.ok(svg.includes(`fill="${COLOR_THEMES.tokyonight.title}"`));
  assert.ok(svg.includes(`fill="${COLOR_THEMES.tokyonight.key}"`));
  assert.ok(svg.includes(`fill="${COLOR_THEMES.tokyonight.value}"`));
  assert.ok(svg.includes('&gt;'));
  assert.ok(svg.includes('Website'));
  assert.ok(svg.includes('↗'));

  const expectedWidth = Math.max(76, Math.ceil('Website'.length * 7.4 + 46));
  assert.ok(svg.includes(`width="${expectedWidth}"`));

  // Prototype-safe theme lookup, customTheme validation, XML escaping & length cap
  const unsafeSvg = generateLinkBadgeSvg({
    label: '<script>"&"\n' + 'x'.repeat(60),
    themeKey: 'constructor',
    customTheme: {
      cardBg: '#101010',
      key: 'url(#evil);</style><script>alert(1)</script>',
      title: '#abcdef'
    }
  });

  assert.equal(unsafeSvg.includes('<script>'), false);
  assert.equal(unsafeSvg.includes('evil'), false);
  assert.ok(unsafeSvg.includes('fill="#101010"'));
  assert.ok(unsafeSvg.includes('fill="#abcdef"'));
  assert.ok(unsafeSvg.includes(`fill="${COLOR_THEMES.dracula.key}"`));
  assert.ok(unsafeSvg.includes('&lt;script&gt;&quot;&amp;&quot;'));

  // Empty/non-string label falls back to Link with minimum width 76
  const fallbackSvg = generateLinkBadgeSvg({ label: '   ' });
  assert.ok(fallbackSvg.includes('>Link</text>'));
  assert.ok(fallbackSvg.includes('width="76"'));
});

test('buildLinkBadgeUrl builds encoded /api/badge URL with optional valid hex customTheme params', () => {
  const url = buildLinkBadgeUrl(
    'https://gitfetch.example.com/',
    { label: 'Twitter/X', href: 'https://x.com/alice', kind: 'twitter' },
    {
      themeKey: 'nord',
      customTheme: {
        cardBg: ' #112233 ',
        separator: '#445566',
        title: 'not-a-hex',
        key: '#778899',
        value: '#aabbcc',
        bg: '#000000',
        dots: ['#111', '#222', '#333']
      }
    }
  );

  const parsed = new URL(url);
  assert.equal(parsed.origin, 'https://gitfetch.example.com');
  assert.equal(parsed.pathname, '/api/badge');
  assert.equal(parsed.searchParams.get('label'), 'Twitter/X');
  assert.equal(parsed.searchParams.get('theme'), 'nord');
  assert.equal(parsed.searchParams.get('cardBg'), '#112233');
  assert.equal(parsed.searchParams.get('separator'), '#445566');
  assert.equal(parsed.searchParams.get('title'), null);
  assert.equal(parsed.searchParams.get('key'), '#778899');
  assert.equal(parsed.searchParams.get('value'), '#aabbcc');
  assert.equal(parsed.searchParams.get('bg'), null);

  // Prototype-safe theme fallback and relative baseUrl
  const relUrl = buildLinkBadgeUrl('', { label: 'Website' }, { themeKey: '__proto__' });
  assert.equal(relUrl, '/api/badge?label=Website&theme=dracula');
});

test('buildReadmeEmbedSnippet formats HTML and Markdown with link dock on/off and escapes attributes', () => {
  const cardUrl = 'https://gitfetch.dev/api/svg?user=alice&theme=dracula';
  const links = [
    { id: 'web-0', label: 'Website', href: 'https://alice.dev', kind: 'web' },
    { id: 'email-1', label: 'Email', href: 'mailto:alice@alice.dev', kind: 'email' }
  ];

  // Dock disabled
  assert.equal(
    buildReadmeEmbedSnippet({
      cardUrl,
      links,
      baseUrl: 'https://gitfetch.dev',
      format: 'html',
      includeLinkDock: false
    }),
    `<img src="${cardUrl}" alt="GitFetch Terminal" />`
  );
  assert.equal(
    buildReadmeEmbedSnippet({
      cardUrl,
      links,
      baseUrl: 'https://gitfetch.dev',
      format: 'md',
      includeLinkDock: false
    }),
    `![GitFetch Terminal](${cardUrl})`
  );

  // Dock enabled with empty links falls back to single card
  assert.equal(
    buildReadmeEmbedSnippet({
      cardUrl,
      links: [],
      baseUrl: 'https://gitfetch.dev',
      format: 'html',
      includeLinkDock: true
    }),
    `<img src="${cardUrl}" alt="GitFetch Terminal" />`
  );

  // HTML dock enabled
  const htmlWithDock = buildReadmeEmbedSnippet({
    cardUrl,
    links,
    baseUrl: 'https://gitfetch.dev',
    themeKey: 'dracula',
    format: 'html',
    includeLinkDock: true
  });
  assert.equal(
    htmlWithDock,
    [
      '<p align="left">',
      `  <img src="${cardUrl}" alt="GitFetch Terminal" /><br />`,
      '  <a href="https://alice.dev"><img src="https://gitfetch.dev/api/badge?label=Website&theme=dracula" alt="Website" /></a>',
      '  <a href="mailto:alice@alice.dev"><img src="https://gitfetch.dev/api/badge?label=Email&theme=dracula" alt="Email" /></a>',
      '</p>'
    ].join('\n')
  );

  // Markdown dock enabled
  const mdWithDock = buildReadmeEmbedSnippet({
    cardUrl,
    links,
    baseUrl: 'https://gitfetch.dev',
    themeKey: 'dracula',
    format: 'md',
    includeLinkDock: true
  });
  assert.equal(
    mdWithDock,
    `![GitFetch Terminal](${cardUrl})\n\n[![Website](https://gitfetch.dev/api/badge?label=Website&theme=dracula)](https://alice.dev) [![Email](https://gitfetch.dev/api/badge?label=Email&theme=dracula)](mailto:alice@alice.dev)`
  );

  // Unsafe hrefs are dropped and HTML quotes/brackets in alt/cardUrl are escaped
  const sanitizedHtml = buildReadmeEmbedSnippet({
    cardUrl: 'https://gitfetch.dev/api/svg?a="><script>',
    links: [
      { id: 'bad-0', label: 'Bad', href: 'javascript:alert(1)', kind: 'web' },
      { id: 'web-1', label: 'A "B" <C>', href: 'https://safe.dev', kind: 'web' }
    ],
    baseUrl: 'https://gitfetch.dev',
    format: 'html',
    includeLinkDock: true
  });
  assert.equal(sanitizedHtml.includes('javascript:'), false);
  assert.equal(sanitizedHtml.includes('<script>'), false);
  assert.ok(sanitizedHtml.includes('alt="A &quot;B&quot; &lt;C&gt;"'));
});

test('buildReadmeEmbedSnippet links the card to cardHref only when it is a safe URL', () => {
  const cardUrl = 'https://gitfetch.dev/api/svg?user=alice&theme=dracula';
  const cardHref = 'https://github.com/alice/gitfetch';
  const links = [{ id: 'web-0', label: 'Website', href: 'https://alice.dev', kind: 'web' }];
  const badgeUrl = 'https://gitfetch.dev/api/badge?label=Website&theme=dracula';
  const snippet = (options) =>
    buildReadmeEmbedSnippet({ cardUrl, baseUrl: 'https://gitfetch.dev', cardHref, ...options });

  const htmlCard = `<a href="${cardHref}"><img src="${cardUrl}" alt="GitFetch Terminal" /></a>`;
  const mdCard = `[![GitFetch Terminal](${cardUrl})](${cardHref})`;

  assert.equal(snippet({ format: 'html' }), htmlCard);
  assert.equal(snippet({ format: 'md' }), mdCard);
  assert.equal(
    snippet({ format: 'html', links }),
    [
      '<p align="left">',
      `  ${htmlCard}<br />`,
      `  <a href="https://alice.dev"><img src="${badgeUrl}" alt="Website" /></a>`,
      '</p>'
    ].join('\n')
  );
  assert.equal(
    snippet({ format: 'md', links }),
    `${mdCard}\n\n[![Website](${badgeUrl})](https://alice.dev)`
  );

  for (const unsafe of ['', null, 'javascript:alert(1)']) {
    assert.equal(
      snippet({ format: 'html', cardHref: unsafe }),
      `<img src="${cardUrl}" alt="GitFetch Terminal" />`
    );
  }
});

test('/api/badge GET route returns SVG with strict caching and security headers', async () => {
  const req = new Request(
    'https://gitfetch.dev/api/badge?label=Website&theme=cyberpunk&cardBg=%23121212&title=evil'
  );
  const res = await getBadgeRoute(req);

  assert.equal(res.status, 200);
  assert.equal(res.headers.get('content-type'), 'image/svg+xml;charset=utf-8');
  assert.equal(res.headers.get('cache-control'), 'public, max-age=86400, s-maxage=604800');
  assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(
    res.headers.get('content-security-policy'),
    "default-src 'none'; style-src 'unsafe-inline';"
  );

  const body = await res.text();
  assert.ok(body.startsWith('<svg '));
  assert.ok(body.includes('fill="#121212"'));
  assert.ok(body.includes(`fill="${COLOR_THEMES.cyberpunk.title}"`));
  assert.equal(body.includes('evil'), false);
  assert.ok(body.includes('Website'));
});

async function fetchBadge(params) {
  const res = await getBadgeRoute(
    new Request(`https://gitfetch.dev/api/badge?${new URLSearchParams(params)}`)
  );
  assert.equal(res.status, 200);
  return res.text();
}

const badgeLabel = (svg) => svg.match(/<title>(.*)<\/title>/s)[1];

test('/api/badge falls back to theme colors for invalid color params', async () => {
  const expected = await fetchBadge({ label: 'Website', theme: 'nord' });
  const invalid = [
    'red',
    '#zzz',
    '#12345',
    '123456',
    'url(javascript:alert(1))',
    '#fff;}</style><script>alert(1)</script>',
    '#fff" onload="alert(1)',
    '#fff\n#000'
  ];

  for (const color of ['cardBg', 'separator', 'title', 'key', 'value']) {
    for (const value of invalid) {
      const svg = await fetchBadge({ label: 'Website', theme: 'nord', [color]: value });
      assert.equal(svg, expected, `${color}=${value}`);
    }
  }

  // One bad color must not discard the valid ones.
  const mixed = await fetchBadge({ label: 'Website', theme: 'nord', title: '#abc', key: 'red' });
  assert.equal(mixed, expected.replace(`fill="${COLOR_THEMES.nord.title}"`, 'fill="#abc"'));
});

test('/api/badge falls back to dracula for unknown themes', async () => {
  const expected = await fetchBadge({ label: 'Website', theme: 'dracula' });
  for (const theme of ['nope', '', 'constructor', '__proto__', '"><script>']) {
    assert.equal(await fetchBadge({ label: 'Website', theme }), expected, theme);
  }
});

test('/api/badge escapes, cleans and shortens labels', async () => {
  const injected = await fetchBadge({ label: '"/><script>x</script>' });
  assert.equal(injected.includes('<script'), false);
  assert.equal(badgeLabel(injected), '&quot;/&gt;&lt;script&gt;x&lt;/script&gt;');

  assert.equal(badgeLabel(await fetchBadge({ label: 'My\r\n\tSite\u0000\u0007\u001b\u007f' })), 'My Site');
  assert.equal(badgeLabel(await fetchBadge({ label: '\u0000\n ' })), 'Link');

  const long = await fetchBadge({ label: 'x'.repeat(5000) });
  assert.equal(badgeLabel(long), 'x'.repeat(32));
  assert.ok(long.includes('width="283"'));

  // Not allowed in XML at all, so the SVG would not render.
  assert.equal(badgeLabel(await fetchBadge({ label: 'My\ufffe Site\uffff' })), 'My Site');
  // The length limit must not cut an emoji in half.
  assert.equal(badgeLabel(await fetchBadge({ label: 'x'.repeat(31) + '🚀' })), 'x'.repeat(31));
});

test('sanitizeStudioConfig persists boolean includeRepoLink', () => {
  assert.equal(sanitizeStudioConfig({ includeRepoLink: false }).statePatch.includeRepoLink, false);
  assert.equal(sanitizeStudioConfig({ includeRepoLink: 'false' }), null);
});

test('sanitizeStudioConfig persists boolean includeLinkDock and ignores non-boolean values', () => {
  const off = sanitizeStudioConfig({ includeLinkDock: false });
  assert.ok(off);
  assert.equal(off.statePatch.includeLinkDock, false);

  const on = sanitizeStudioConfig({ includeLinkDock: true });
  assert.ok(on);
  assert.equal(on.statePatch.includeLinkDock, true);

  const invalid = sanitizeStudioConfig({ includeLinkDock: 'true' });
  assert.equal(invalid, null);
});
