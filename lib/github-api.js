/**
 * GitHub API Helper Module
 * Fetches user profile, repository statistics, and calculates profile metrics.
 */

const GITHUB_USERNAME_RE = /^[a-zA-Z0-9_-]{1,39}$/;

function gitHubError(message, code) {
  return Object.assign(new Error(message), { code });
}

function buildGitHubHeaders(tokenOverride) {
  const headers = {
    Accept: 'application/vnd.github+json'
  };

  if (typeof window === 'undefined') {
    headers['User-Agent'] = 'gitfetch-readme-generator';
    const token =
      tokenOverride !== undefined
        ? tokenOverride
        : typeof process !== 'undefined'
          ? process.env?.GITHUB_TOKEN
          : undefined;
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  return headers;
}

/**
 * Format UTC calendar duration between account creation date and now.
 */
export function formatAccountUptime(createdAt, now = new Date()) {
  const start = new Date(createdAt);
  if (Number.isNaN(start.getTime()) || start > now) {
    return '0 years, 0 months, 0 days';
  }

  let years = now.getUTCFullYear() - start.getUTCFullYear();
  let months = now.getUTCMonth() - start.getUTCMonth();
  let days = now.getUTCDate() - start.getUTCDate();

  if (days < 0) {
    months -= 1;
    if (months < 0) {
      months += 12;
      years -= 1;
    }
    const anchorYear = start.getUTCFullYear() + years;
    const anchorMonth = start.getUTCMonth() + months;
    const maxDayInAnchorMonth = new Date(Date.UTC(anchorYear, anchorMonth + 1, 0)).getUTCDate();
    const anchorDay = Math.min(start.getUTCDate(), maxDayInAnchorMonth);
    const nowUtcMidnight = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
    const anchorUtcMidnight = Date.UTC(anchorYear, anchorMonth, anchorDay);
    days = Math.max(0, Math.round((nowUtcMidnight - anchorUtcMidnight) / 86400000));
  } else if (months < 0) {
    months += 12;
    years -= 1;
  }

  years = Math.max(0, years);
  months = Math.max(0, months);
  days = Math.max(0, days);

  return `${years} ${years === 1 ? 'year' : 'years'}, ${months} ${months === 1 ? 'month' : 'months'}, ${days} ${days === 1 ? 'day' : 'days'}`;
}

function extractTopLanguages(repos, limit = 4) {
  const nonForkCounts = {};
  const allCounts = {};

  for (const repo of repos) {
    if (!repo || !repo.language) continue;
    allCounts[repo.language] = (allCounts[repo.language] || 0) + 1;
    if (!repo.fork) {
      nonForkCounts[repo.language] = (nonForkCounts[repo.language] || 0) + 1;
    }
  }

  const counts = Object.keys(nonForkCounts).length > 0 ? nonForkCounts : allCounts;
  return Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([language]) => language);
}

/**
 * Star count of a public repository ("owner/name"), or null if GitHub sends
 * an unexpected body. Throws when the request fails.
 */
export async function fetchRepoStars(repo, options = {}) {
  const { fetchImpl = fetch, token, revalidate, signal } = options;
  const request = (headers) =>
    fetchImpl(`https://api.github.com/repos/${repo}`, {
      headers,
      ...(signal ? { signal } : {}),
      ...(revalidate ? { next: { revalidate } } : {})
    });

  const headers = buildGitHubHeaders(token);
  let res = await request(headers);
  if (res.status === 401 && headers.Authorization) {
    res = await request(buildGitHubHeaders(null));
  }
  if (!res.ok) throw new Error(`GitHub API error (${res.status})`);

  const { stargazers_count: stars } = await res.json();
  return Number.isFinite(stars) ? stars : null;
}

/**
 * Options:
 *   fetchImpl      fetch replacement (tests)
 *   token          overrides GITHUB_TOKEN
 *   revalidate     seconds to keep successful responses in the Next.js data
 *                  cache; only has an effect on the server
 *   signal         AbortSignal applied to every request
 *   includeSocial  set to false to skip the social accounts request
 *
 * Errors carry a `code` of invalid_username, not_found or rate_limited when
 * the reason is known.
 */
export async function fetchGitHubUser(username, options = {}) {
  const { fetchImpl = fetch, token, revalidate, signal, includeSocial = true } = options;

  if (!username || typeof username !== 'string' || !username.trim()) {
    throw gitHubError('Please enter a valid GitHub username.', 'invalid_username');
  }

  const cleanUser = username.trim().replace(/^@/, '');
  if (!GITHUB_USERNAME_RE.test(cleanUser)) {
    throw gitHubError('Please enter a valid GitHub username.', 'invalid_username');
  }

  let headers = buildGitHubHeaders(token);
  const request = (url) =>
    fetchImpl(url, {
      headers,
      ...(signal ? { signal } : {}),
      ...(revalidate ? { next: { revalidate } } : {})
    });
  const encodedUser = encodeURIComponent(cleanUser);
  const userUrl = `https://api.github.com/users/${encodedUser}`;

  let res = await request(userUrl);
  if (res.status === 401 && headers.Authorization) {
    // An expired or revoked token would otherwise break every card.
    console.warn('GITHUB_TOKEN was rejected by GitHub, retrying without it.');
    headers = buildGitHubHeaders(null);
    res = await request(userUrl);
  }
  if (!res.ok) {
    if (res.status === 404) {
      throw gitHubError(`GitHub user "${cleanUser}" not found.`, 'not_found');
    }
    const remaining = res.headers?.get?.('x-ratelimit-remaining');
    if (res.status === 429 || (res.status === 403 && remaining === '0')) {
      throw gitHubError(
        'GitHub API rate limit exceeded. Please try again later or configure GITHUB_TOKEN on the server.',
        'rate_limited'
      );
    }
    throw new Error(`GitHub API error (${res.status}): ${res.statusText || 'Request failed'}`);
  }

  const data = await res.json();
  const publicRepoCount = Number.isFinite(data.public_repos) ? data.public_repos : 0;
  const maxRepoPages = headers.Authorization ? 5 : 3;

  const [firstReposResult, socialResult] = await Promise.allSettled([
    publicRepoCount > 0
      ? request(`https://api.github.com/users/${encodedUser}/repos?per_page=100&page=1&sort=updated`)
      : Promise.resolve(null),
    includeSocial ? request(`https://api.github.com/users/${encodedUser}/social_accounts`) : Promise.resolve(null)
  ]);

  let allRepos = [];
  // False when a repo page failed, so callers can tell "0 stars" from "unknown".
  let starsLoaded = publicRepoCount === 0;
  try {
    if (firstReposResult.status === 'fulfilled' && firstReposResult.value?.ok) {
      const firstPageRepos = await firstReposResult.value.json();
      if (Array.isArray(firstPageRepos)) {
        allRepos = [...firstPageRepos];
        starsLoaded = true;

        if (firstPageRepos.length === 100 && publicRepoCount > 100) {
          const totalPages = Math.min(maxRepoPages, Math.ceil(publicRepoCount / 100));
          const extraPagePromises = [];
          for (let page = 2; page <= totalPages; page++) {
            extraPagePromises.push(
              request(`https://api.github.com/users/${encodedUser}/repos?per_page=100&page=${page}&sort=updated`)
            );
          }
          const extraResults = await Promise.allSettled(extraPagePromises);
          for (const result of extraResults) {
            const pageRepos =
              result.status === 'fulfilled' && result.value?.ok ? await result.value.json() : null;
            if (Array.isArray(pageRepos)) {
              allRepos.push(...pageRepos);
            } else {
              starsLoaded = false;
            }
          }
        }
      }
    }
  } catch (e) {
    starsLoaded = false;
    console.warn('Could not fetch repo stats:', e);
  }

  let linkedinUsername = data.linkedin_username || '';
  try {
    if (socialResult.status === 'fulfilled' && socialResult.value?.ok) {
      const socialAccounts = await socialResult.value.json();
      if (Array.isArray(socialAccounts)) {
        for (const account of socialAccounts) {
          if (account?.provider === 'linkedin') {
            const match = account.url?.match(/(\/in\/[^/?#]+)/);
            linkedinUsername = match ? match[1] : account.url || '';
          }
        }
      }
    }
  } catch (e) {
    console.warn('Could not fetch social accounts:', e);
  }

  const totalStars = allRepos.reduce((sum, repo) => sum + (repo?.stargazers_count || 0), 0);
  const topLanguages = extractTopLanguages(allRepos, 4);
  const uptimeStr = formatAccountUptime(data.created_at);

  return {
    username: data.login,
    name: data.name || data.login,
    avatarUrl: data.avatar_url,
    bio: data.bio || '',
    languages: topLanguages.length > 0 ? topLanguages.join(', ') : '',
    company: data.company || 'Freelance / Open Source',
    location: data.location || 'Earth',
    publicRepos: data.public_repos,
    followers: data.followers,
    following: data.following,
    stars: totalStars,
    starsLoaded,
    createdAt: data.created_at,
    uptime: uptimeStr,
    email: data.email || '',
    blog: data.blog || '',
    twitter: data.twitter_username || '',
    linkedin: linkedinUsername
  };
}
