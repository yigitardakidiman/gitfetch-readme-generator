import test from 'node:test';
import assert from 'node:assert/strict';
import { GET } from '../app/api/github-user/route.js';
import { importGitHubProfile } from '../lib/studio-import.js';

const json = (body, init) => new Response(JSON.stringify(body), init);
const rateLimited = () => new Response(null, { status: 403, headers: { 'x-ratelimit-remaining': '0' } });
const PROFILE = {
  login: 'alice',
  email: 'alice@example.com',
  public_repos: 1,
  followers: 2,
  following: 3,
  created_at: '2024-12-16T22:27:49Z'
};

function gitHubResponse(url, { user, repos } = {}) {
  if (url.includes('/repos?')) return repos?.() ?? json([{ stargazers_count: 5, language: 'C' }]);
  if (url.includes('/social_accounts')) return json([]);
  return user?.() ?? json(PROFILE);
}

async function callRoute(t, user, overrides) {
  const calls = [];
  t.mock.method(console, 'warn', () => {});
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    calls.push({ url: String(url), init });
    return gitHubResponse(String(url), overrides);
  });
  const res = await GET(new Request(`http://localhost/api/github-user?user=${encodeURIComponent(user)}`));
  return { res, body: await res.json(), calls };
}

test('/api/github-user returns a cached profile without the email address', async (t) => {
  const { res, body, calls } = await callRoute(t, 'alice');
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('Cache-Control'), 'public, max-age=60, s-maxage=900');
  assert.equal(body.username, 'alice');
  assert.equal(body.stars, 5);
  assert.equal(body.email, '');
  assert.ok(calls.every(({ init }) => init.next.revalidate === 900));
});

test('/api/github-user uses GITHUB_TOKEN without exposing it', async (t) => {
  const previous = process.env.GITHUB_TOKEN;
  process.env.GITHUB_TOKEN = 'test-token';
  t.after(() => {
    if (previous === undefined) delete process.env.GITHUB_TOKEN;
    else process.env.GITHUB_TOKEN = previous;
  });
  const { body, calls } = await callRoute(t, 'alice');
  assert.ok(calls.every(({ init }) => init.headers.Authorization === 'Bearer test-token'));
  assert.ok(!JSON.stringify(body).includes('test-token'));
});

test('/api/github-user maps errors to status codes and never caches them', async (t) => {
  const cases = [
    ['../etc', {}, 400, /valid GitHub username/],
    ['alice', { user: () => new Response(null, { status: 404 }) }, 404, /not found/],
    ['alice', { user: rateLimited }, 429, /not available/],
    ['alice', { user: () => new Response(null, { status: 500 }) }, 502, /not available/]
  ];
  for (const [user, overrides, status, message] of cases) {
    const { res, body } = await callRoute(t, user, overrides);
    assert.equal(res.status, status);
    assert.match(body.error, message);
    assert.equal(res.headers.get('Cache-Control'), 'no-store');
    t.mock.restoreAll();
  }
});

test('/api/github-user does not cache a profile with missing stars', async (t) => {
  const { res } = await callRoute(t, 'alice', { repos: () => new Response(null, { status: 500 }) });
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('Cache-Control'), 'no-store');
});

// Browser side: `api` answers our own endpoint, `overrides` answers GitHub.
function browserFetch(api, overrides) {
  const calls = [];
  const fetchImpl = async (url) => {
    calls.push(url);
    return url.startsWith('/api/') ? api() : gitHubResponse(url, overrides);
  };
  return { fetchImpl, calls };
}

test('importGitHubProfile uses our API and leaves GitHub alone when it works', async () => {
  const { fetchImpl, calls } = browserFetch(() => json({ username: 'alice' }));
  assert.deepEqual(await importGitHubProfile('@alice', { fetchImpl }), { username: 'alice' });
  assert.deepEqual(calls, ['/api/github-user?user=%40alice']);
});

test('importGitHubProfile asks GitHub directly when our API fails', async (t) => {
  t.mock.method(console, 'warn', () => {});
  const failures = [
    () => json({ error: 'x' }, { status: 429 }),
    () => json({ error: 'x' }, { status: 502 }),
    () => {
      throw new TypeError('Failed to fetch');
    }
  ];
  for (const api of failures) {
    const { fetchImpl } = browserFetch(api);
    assert.equal((await importGitHubProfile('alice', { fetchImpl })).username, 'alice');
  }
});

test('importGitHubProfile shows errors meant for visitors', async () => {
  const missing = browserFetch(() => json({ error: 'GitHub user "x" not found.' }, { status: 404 }));
  await assert.rejects(() => importGitHubProfile('x', missing), /"x" not found/);
  assert.equal(missing.calls.length, 1);

  const limited = browserFetch(() => json({ error: 'x' }, { status: 429 }), { user: rateLimited });
  await assert.rejects(
    () => importGitHubProfile('alice', limited),
    (e) => /request limit is reached/.test(e.message) && !e.message.includes('GITHUB_TOKEN')
  );
});
