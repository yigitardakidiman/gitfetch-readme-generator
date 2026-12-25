import test from 'node:test';
import assert from 'node:assert/strict';
import { GET } from '../app/api/svg/route.js';
import { formatAccountUptime } from '../lib/github-api.js';
import { encodeConfig, encodeConfigRaw, COMPRESSED_CONFIG_PREFIX } from '../lib/config-codec.js';

const CREATED_AT = '2024-12-16T22:27:49Z';
const CONFIG = {
  fields: [
    { key: 'OS', value: 'Windows 11' },
    { key: 'Uptime', value: '2 years, 0 months, 1 day' },
    { key: 'Host', value: 'Hand written host' },
    { key: '', value: '' },
    { key: 'SECTION: GitHub Stats', value: 'GitHub Stats' },
    { key: 'Repos', value: '3 | Stars: 4' },
    { key: 'Followers', value: '5 | Following: 6' }
  ],
  headerTitle: 'alice@github',
  headerSeparator: '------------',
  customTheme: null
};

const json = (body, init) => new Response(JSON.stringify(body), init);

// GitHub stand-in. Like the Next.js data cache, it only reuses successful
// responses of requests that ask for `next.revalidate`.
function mockGitHub(t, overrides = {}) {
  const apiCalls = [];
  const cache = new Map();
  const respond = (url) => {
    if (url.includes('/repos?')) {
      return overrides.repos?.() ?? json([{ stargazers_count: 30 }, { stargazers_count: 12 }]);
    }
    if (url.includes('/social_accounts')) return json([]);
    return (
      overrides.user?.() ??
      json({ login: 'alice', public_repos: 21, followers: 35, following: 30, created_at: CREATED_AT })
    );
  };

  t.mock.method(console, 'warn', () => {});
  t.mock.method(globalThis, 'fetch', async (input, init = {}) => {
    const url = String(input);
    if (!url.startsWith('https://api.github.com/')) return new Response(null, { status: 404 });
    if (cache.has(url)) return cache.get(url).clone();
    apiCalls.push(url);
    const res = await respond(url, init);
    if (res.status === 200 && init.next?.revalidate > 0) cache.set(url, res.clone());
    return res;
  });
  return apiCalls;
}

async function renderCard(params) {
  const query = new URLSearchParams({ user: 'alice', presetAscii: 'octocat', ...params });
  const res = await GET(new Request(`http://localhost/api/svg?${query}`));
  assert.equal(res.status, 200);
  const text = (await res.text()).replace(/<[^>]*>/g, ' ').replace(/&#160;/g, ' ').replace(/\s+/g, ' ');
  return { text, cacheControl: res.headers.get('Cache-Control') };
}

const assertSnapshot = (text) => {
  assert.match(text, /2 years, 0 months, 1 day\b/);
  assert.match(text, /3 \| Stars: 4\b/);
  assert.match(text, /5 \| Following: 6\b/);
};

test('/api/svg refreshes GitHub stats for raw and compressed configs', async (t) => {
  mockGitHub(t);
  const raw = encodeConfigRaw(CONFIG);
  const compressed = await encodeConfig(CONFIG);
  assert.equal(raw.startsWith(COMPRESSED_CONFIG_PREFIX), false);
  assert.equal(compressed.startsWith(COMPRESSED_CONFIG_PREFIX), true);

  for (const config of [raw, compressed]) {
    const { text, cacheControl } = await renderCard({ config });
    assert.match(text, /21 \| Stars: 42\b/);
    assert.match(text, /35 \| Following: 30\b/);
    assert.ok(text.includes(formatAccountUptime(CREATED_AT)));
    assert.match(text, /Windows 11/);
    assert.match(text, /Hand written host/);
    assert.equal(cacheControl, 'public, max-age=3600, s-maxage=3600');
  }
});

test('/api/svg does not call the GitHub API again for a cached user', async (t) => {
  const apiCalls = mockGitHub(t);
  const config = encodeConfigRaw(CONFIG);

  await renderCard({ config });
  assert.equal(apiCalls.length, 2);
  await renderCard({ config, theme: 'nord' });
  assert.equal(apiCalls.length, 2);

  // A plain card reuses the same responses and only adds the social accounts.
  await renderCard({});
  assert.equal(apiCalls.length, 3);
  await renderCard({ theme: 'matrix' });
  assert.equal(apiCalls.length, 3);
});

test('/api/svg shows config values when GitHub is unavailable', async (t) => {
  const failures = {
    'rate limit': () => new Response(null, { status: 403, headers: { 'x-ratelimit-remaining': '0' } }),
    'server error': () => new Response(null, { status: 500 }),
    'unknown user': () => new Response(null, { status: 404 }),
    'network error': () => Promise.reject(new TypeError('fetch failed')),
    timeout: () => Promise.reject(new DOMException('timed out', 'TimeoutError'))
  };
  for (const [name, user] of Object.entries(failures)) {
    await t.test(name, async (st) => {
      mockGitHub(st, { user });
      const { text, cacheControl } = await renderCard({ config: encodeConfigRaw(CONFIG) });
      assertSnapshot(text);
      assert.equal(cacheControl, 'public, max-age=300, s-maxage=300');
    });
  }
});

test('/api/svg gives up on a slow GitHub API', async (t) => {
  mockGitHub(t);
  const signals = [];
  const inner = globalThis.fetch;
  t.mock.method(globalThis, 'fetch', (url, init) => {
    if (String(url).startsWith('https://api.github.com/')) signals.push(init.signal);
    return inner(url, init);
  });
  const timeout = t.mock.method(AbortSignal, 'timeout', () => AbortSignal.abort());

  await renderCard({ config: encodeConfigRaw(CONFIG) });
  assert.equal(timeout.mock.calls[0].arguments[0], 3000);
  assert.ok(signals.length > 0 && signals.every((signal) => signal instanceof AbortSignal));
});

test('/api/svg keeps the configured star count when only the repo list fails', async (t) => {
  mockGitHub(t, { repos: () => new Response(null, { status: 502 }) });
  const { text, cacheControl } = await renderCard({ config: encodeConfigRaw(CONFIG) });
  assert.match(text, /21 \| Stars: 4\b/);
  assert.match(text, /35 \| Following: 30\b/);
  assert.equal(cacheControl, 'public, max-age=300, s-maxage=300');
});

test('/api/svg does not use GitHub stats for custom titles or cards without stat rows', async (t) => {
  const apiCalls = mockGitHub(t);

  const { text } = await renderCard({
    config: encodeConfigRaw({ ...CONFIG, headerTitle: 'alice@laptop' })
  });
  assertSnapshot(text);

  await renderCard({ config: encodeConfigRaw({ ...CONFIG, fields: [{ key: 'OS', value: 'Linux' }] }) });
  assert.equal(apiCalls.length, 0);
});

test('/api/svg never loads GitHub data for an untouched or blank Studio title', async (t) => {
  mockGitHub(t);
  const requests = () => globalThis.fetch.mock.calls.map((call) => String(call.arguments[0]));

  // presetAscii is empty, so a real user would get their avatar downloaded.
  for (const [user, headerTitle] of [['username', 'username@github'], ['user', '']]) {
    const config = encodeConfigRaw({ ...CONFIG, headerTitle });
    const { text, cacheControl } = await renderCard({ user, presetAscii: '', config });
    assertSnapshot(text);
    assert.equal(cacheControl, 'public, max-age=3600, s-maxage=3600');
  }
  assert.deepEqual(requests(), []);

  await renderCard({ presetAscii: '', config: encodeConfigRaw(CONFIG) });
  assert.ok(requests().some((url) => url === 'https://github.com/alice.png?size=200'));
});
