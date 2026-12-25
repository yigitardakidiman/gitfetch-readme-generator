import { fetchGitHubUser } from '../../../lib/github-api.js';

export const runtime = 'nodejs';

// Seconds a profile is reused before GitHub is asked again.
const PROFILE_MAX_AGE = 900;
const TIMEOUT_MS = 8000;
const STATUS_BY_CODE = { invalid_username: 400, not_found: 404, rate_limited: 429 };

/**
 * Profile data for the Studio import. Runs on the server so that it uses
 * GITHUB_TOKEN instead of the visitor's 60 requests per hour.
 */
export async function GET(request) {
  const user = new URL(request.url).searchParams.get('user');
  try {
    const profile = await fetchGitHubUser(user, {
      revalidate: PROFILE_MAX_AGE,
      signal: AbortSignal.timeout(TIMEOUT_MS)
    });
    // GitHub only shows this address to signed-in users, so don't pass it on.
    profile.email = '';
    return Response.json(profile, {
      headers: {
        'Cache-Control': profile.starsLoaded
          ? `public, max-age=60, s-maxage=${PROFILE_MAX_AGE}`
          : 'no-store'
      }
    });
  } catch (e) {
    const status = STATUS_BY_CODE[e?.code] || 502;
    if (status >= 429) console.warn('GitHub profile import failed:', e?.message || e);
    return Response.json(
      { error: status >= 429 ? 'GitHub is not available right now.' : e.message },
      { status, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}
