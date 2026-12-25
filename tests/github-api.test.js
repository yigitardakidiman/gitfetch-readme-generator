import test from 'node:test';
import assert from 'node:assert/strict';
import { fetchGitHubUser, fetchRepoStars, formatAccountUptime } from '../lib/github-api.js';

test('formatAccountUptime calculates exact UTC calendar durations', () => {
  assert.equal(
    formatAccountUptime('2020-01-15T00:00:00Z', new Date('2024-03-20T00:00:00Z')),
    '4 years, 2 months, 5 days'
  );
  assert.equal(
    formatAccountUptime('2023-02-10T00:00:00Z', new Date('2024-03-11T00:00:00Z')),
    '1 year, 1 month, 1 day'
  );
  assert.equal(
    formatAccountUptime('2023-01-31T00:00:00Z', new Date('2023-03-01T00:00:00Z')),
    '0 years, 1 month, 1 day'
  );
  assert.equal(
    formatAccountUptime('2020-02-29T00:00:00Z', new Date('2024-02-29T00:00:00Z')),
    '4 years, 0 months, 0 days'
  );
  assert.equal(
    formatAccountUptime('2099-01-01T00:00:00Z', new Date('2024-01-01T00:00:00Z')),
    '0 years, 0 months, 0 days'
  );
  assert.equal(formatAccountUptime('not-a-date'), '0 years, 0 months, 0 days');
});

test('fetchGitHubUser validates usernames before making network calls', async () => {
  let called = false;
  const spyFetch = async () => {
    called = true;
    throw new Error('Should not be reached');
  };

  await assert.rejects(() => fetchGitHubUser('', { fetchImpl: spyFetch }), /valid GitHub username/);
  await assert.rejects(() => fetchGitHubUser('   ', { fetchImpl: spyFetch }), /valid GitHub username/);
  await assert.rejects(() => fetchGitHubUser('../etc', { fetchImpl: spyFetch }), /valid GitHub username/);
  await assert.rejects(() => fetchGitHubUser('user/repo', { fetchImpl: spyFetch }), /valid GitHub username/);
  assert.equal(called, false);
});

test('fetchGitHubUser sends auth headers, paginates repos, prioritizes non-forks, and parses LinkedIn', async () => {
  const requests = [];
  const page1 = Array.from({ length: 100 }, (_, i) => ({
    stargazers_count: 1,
    fork: false,
    language: i < 60 ? 'TypeScript' : 'Rust'
  }));
  const page2 = Array.from({ length: 100 }, () => ({
    stargazers_count: 2,
    fork: true,
    language: 'Python'
  }));
  const page3 = Array.from({ length: 50 }, () => ({
    stargazers_count: 3,
    fork: false,
    language: 'Go'
  }));

  const mockFetch = async (url, init) => {
    requests.push({ url, headers: init?.headers });
    if (url === 'https://api.github.com/users/octocat') {
      return {
        ok: true,
        status: 200,
        json: async () => ({
          login: 'octocat',
          name: 'The Octocat',
          avatar_url: 'https://avatars.githubusercontent.com/u/583231?v=4',
          bio: 'GitHub Mascot',
          company: 'GitHub',
          location: 'SF',
          public_repos: 250,
          followers: 100,
          following: 5,
          created_at: '2020-01-15T00:00:00Z',
          email: 'octo@github.com',
          blog: 'https://github.blog',
          twitter_username: 'octocat'
        })
      };
    }
    if (url.includes('/repos?') && url.includes('&page=1&')) {
      return { ok: true, status: 200, json: async () => page1 };
    }
    if (url.includes('/repos?') && url.includes('&page=2&')) {
      return { ok: true, status: 200, json: async () => page2 };
    }
    if (url.includes('/repos?') && url.includes('&page=3&')) {
      return { ok: true, status: 200, json: async () => page3 };
    }
    if (url.includes('/social_accounts')) {
      return {
        ok: true,
        status: 200,
        json: async () => [
          { provider: 'linkedin', url: 'https://www.linkedin.com/in/octocat-dev/?trk=public' }
        ]
      };
    }
    throw new Error(`Unexpected URL: ${url}`);
  };

  const result = await fetchGitHubUser('@octocat', { fetchImpl: mockFetch, token: 'ghp_secret' });
  assert.equal(result.username, 'octocat');
  assert.equal(result.stars, 450);
  assert.equal(result.languages, 'TypeScript, Go, Rust');
  assert.equal(result.linkedin, '/in/octocat-dev');
  assert.equal(requests.length, 5);

  for (const req of requests) {
    assert.equal(req.headers.Authorization, 'Bearer ghp_secret');
    assert.equal(req.headers.Accept, 'application/vnd.github+json');
    assert.equal(req.headers['User-Agent'], 'gitfetch-readme-generator');
  }
});

test('fetchGitHubUser falls back to fork languages and skips /repos when public_repos is 0', async () => {
  const forkOnlyFetch = async (url) => {
    if (url.endsWith('/users/forker')) {
      return {
        ok: true,
        status: 200,
        json: async () => ({
          login: 'forker',
          public_repos: 2,
          followers: 1,
          following: 1,
          created_at: '2022-01-01T00:00:00Z'
        })
      };
    }
    if (url.includes('/repos?')) {
      return {
        ok: true,
        status: 200,
        json: async () => [
          { stargazers_count: 4, fork: true, language: 'Python' },
          { stargazers_count: 1, fork: true, language: 'C' }
        ]
      };
    }
    return { ok: true, status: 200, json: async () => [] };
  };

  const forkUser = await fetchGitHubUser('forker', { fetchImpl: forkOnlyFetch });
  assert.equal(forkUser.stars, 5);
  assert.equal(forkUser.languages, 'Python, C');

  const zeroUrls = [];
  const zeroFetch = async (url) => {
    zeroUrls.push(url);
    if (url.endsWith('/users/empty')) {
      return {
        ok: true,
        status: 200,
        json: async () => ({
          login: 'empty',
          public_repos: 0,
          followers: 0,
          following: 0,
          created_at: '2024-01-01T00:00:00Z'
        })
      };
    }
    return { ok: true, status: 200, json: async () => [] };
  };
  const emptyUser = await fetchGitHubUser('empty', { fetchImpl: zeroFetch });
  assert.equal(emptyUser.stars, 0);
  assert.equal(zeroUrls.some((u) => u.includes('/repos')), false);
});

test('fetchGitHubUser surfaces clear errors for 403 rate limit, 429, and 404', async () => {
  const rateLimit403 = async () => ({
    ok: false,
    status: 403,
    statusText: 'Forbidden',
    headers: new Headers({ 'x-ratelimit-remaining': '0' })
  });
  await assert.rejects(() => fetchGitHubUser('octocat', { fetchImpl: rateLimit403 }), /rate limit/i);

  const rateLimit429 = async () => ({
    ok: false,
    status: 429,
    statusText: 'Too Many Requests',
    headers: new Headers()
  });
  await assert.rejects(() => fetchGitHubUser('octocat', { fetchImpl: rateLimit429 }), /rate limit/i);

  const notFound = async () => ({
    ok: false,
    status: 404,
    statusText: 'Not Found',
    headers: new Headers()
  });
  await assert.rejects(() => fetchGitHubUser('missing-user', { fetchImpl: notFound }), /not found/i);
});

const okJson = (body) => ({ ok: true, status: 200, json: async () => body });
const sampleUser = {
  login: 'octocat',
  public_repos: 150,
  followers: 1,
  following: 2,
  created_at: '2020-01-15T00:00:00Z'
};

test('fetchGitHubUser passes cache and abort options to every request', async () => {
  const inits = [];
  const signal = new AbortController().signal;
  const mockFetch = async (url, init) => {
    inits.push(init);
    if (url.includes('/repos?')) return okJson(Array.from({ length: 100 }, () => ({ stargazers_count: 1 })));
    return okJson(url.includes('/social_accounts') ? [] : sampleUser);
  };

  await fetchGitHubUser('octocat', { fetchImpl: mockFetch, revalidate: 3600, signal });
  assert.equal(inits.length, 4);
  for (const init of inits) {
    assert.deepEqual(init.next, { revalidate: 3600 });
    assert.equal(init.signal, signal);
  }

  inits.length = 0;
  await fetchGitHubUser('octocat', { fetchImpl: mockFetch, includeSocial: false });
  assert.equal(inits.length, 3);
  assert.equal(inits.some((init) => 'next' in init || 'signal' in init), false);
});

test('fetchGitHubUser retries without the token when GitHub rejects it', async (t) => {
  t.mock.method(console, 'warn', () => {});
  const auth = [];
  const mockFetch = async (url, init) => {
    auth.push(init.headers.Authorization);
    if (init.headers.Authorization) return { ok: false, status: 401, headers: new Headers() };
    return okJson(url.includes('/users/octocat/') ? [] : sampleUser);
  };

  const result = await fetchGitHubUser('octocat', { fetchImpl: mockFetch, token: 'expired' });
  assert.equal(result.followers, 1);
  assert.deepEqual(auth, ['Bearer expired', undefined, undefined, undefined]);
});

test('fetchGitHubUser reports when the star count is incomplete', async () => {
  const withRepos = (repos) => async (url) => {
    if (url.includes('/repos?')) return repos(url);
    return okJson(url.includes('/social_accounts') ? [] : sampleUser);
  };
  const failed = { ok: false, status: 502 };
  const page = okJson(Array.from({ length: 100 }, () => ({ stargazers_count: 1 })));

  const all = await fetchGitHubUser('octocat', { fetchImpl: withRepos(() => page) });
  assert.equal(all.starsLoaded, true);
  const none = await fetchGitHubUser('octocat', { fetchImpl: withRepos(() => failed) });
  assert.equal(none.starsLoaded, false);
  const partial = await fetchGitHubUser('octocat', {
    fetchImpl: withRepos((url) => (url.includes('&page=2&') ? failed : page))
  });
  assert.equal(partial.starsLoaded, false);
});

test('fetchRepoStars returns the star count and passes cache options', async () => {
  const calls = [];
  const mockFetch = async (url, init) => {
    calls.push({ url, init });
    return okJson({ stargazers_count: 12 });
  };
  assert.equal(await fetchRepoStars('alice/repo', { fetchImpl: mockFetch, revalidate: 3600 }), 12);
  assert.equal(calls[0].url, 'https://api.github.com/repos/alice/repo');
  assert.deepEqual(calls[0].init.next, { revalidate: 3600 });
});

test('fetchRepoStars handles rejected tokens, failures and unexpected bodies', async () => {
  const rejectsToken = async (_url, init) =>
    init.headers.Authorization ? { ok: false, status: 401 } : okJson({ stargazers_count: 3 });
  assert.equal(await fetchRepoStars('alice/repo', { fetchImpl: rejectsToken, token: 'expired' }), 3);

  const failing = async () => ({ ok: false, status: 403 });
  await assert.rejects(() => fetchRepoStars('alice/repo', { fetchImpl: failing }), /403/);
  assert.equal(await fetchRepoStars('alice/repo', { fetchImpl: async () => okJson({}) }), null);
});
