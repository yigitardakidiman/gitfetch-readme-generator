import { fetchGitHubUser } from './github-api.js';

/**
 * Load a GitHub profile for the Studio through our own API. If the API can't
 * answer, ask GitHub directly from the browser.
 */
export async function importGitHubProfile(username, { fetchImpl = fetch } = {}) {
  let res = null;
  try {
    res = await fetchImpl(`/api/github-user?user=${encodeURIComponent(username)}`);
    if (res.ok) return await res.json();
  } catch (e) {
    console.warn('Profile API unavailable, asking GitHub directly:', e?.message || e);
  }

  if (res?.status === 400 || res?.status === 404) {
    const body = await res.json().catch(() => null);
    if (body?.error) throw new Error(body.error);
  }

  try {
    return await fetchGitHubUser(username, { fetchImpl });
  } catch (e) {
    if (e?.code === 'rate_limited') {
      throw new Error("GitHub's request limit is reached. Please try again later.");
    }
    throw e;
  }
}
