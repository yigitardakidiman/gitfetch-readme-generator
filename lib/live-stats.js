/**
 * Live GitHub stats for Studio embeds.
 *
 * A Studio embed carries its field values inside `config`, so the GitHub
 * numbers are a snapshot from the day the URL was copied. These helpers replace
 * that snapshot with current numbers, but only in rows that still look exactly
 * like what Studio generated. Anything the user typed stays untouched.
 */

const REPOS_RE = /^\d+ \| Stars: (\d+)$/;
const FOLLOWERS_RE = /^\d+ \| Following: \d+$/;
const UPTIME_RE = /^(\d+) years?, (\d+) months?, (\d+) days?$/;

const DAY_MS = 86400000;
// First GitFetch release: no Studio snapshot can be older than this.
const FIRST_RELEASE_MS = Date.UTC(2026, 6, 22);
// Studio used 365-day years and 30-day months before v1.3.0, which can be off
// by about a month compared to calendar math.
const UPTIME_SLACK_MS = 45 * DAY_MS;

function fieldKind(field) {
  const key = (field?.key || '').trim().replace(/:$/, '').toLowerCase();
  const value = (field?.value || '').trim();
  if (key === 'repos' && REPOS_RE.test(value)) return 'repos';
  if (key === 'followers' && FOLLOWERS_RE.test(value)) return 'followers';
  if (key === 'uptime' && UPTIME_RE.test(value)) return 'uptime';
  return null;
}

/**
 * True when an uptime value could be a snapshot of this account's age.
 * People also use "Uptime" for their own age or a machine; adding such a value
 * to the account creation date lands outside GitFetch's lifetime.
 */
function isAccountUptime(value, createdAt, now) {
  const created = new Date(createdAt);
  const match = value.trim().match(UPTIME_RE);
  if (!match || Number.isNaN(created.getTime())) return false;
  const [years, months, days] = match.slice(1).map(Number);
  const copiedAt = Date.UTC(
    created.getUTCFullYear() + years,
    created.getUTCMonth() + months,
    created.getUTCDate() + days
  );
  return (
    copiedAt >= FIRST_RELEASE_MS - UPTIME_SLACK_MS &&
    copiedAt <= now.getTime() + UPTIME_SLACK_MS
  );
}

/**
 * Studio derives `user` from the text before "@" in the title, so for a title
 * like "alice@laptop" it may name an unrelated GitHub account. Only the
 * "<user>@github" title that the GitHub import writes is trusted.
 */
export function isGitHubTitle(title, user) {
  if (typeof title !== 'string' || !user) return false;
  return title.trim().toLowerCase() === `${user}@github`.toLowerCase();
}

export function hasLiveFields(fields) {
  return Array.isArray(fields) && fields.some((field) => fieldKind(field) !== null);
}

/**
 * Return a copy of `fields` with Studio-generated stat rows brought up to date.
 * `stats` is the result of fetchGitHubUser. Numbers it could not load keep
 * their value from the config.
 */
export function refreshLiveFields(fields, stats, now = new Date()) {
  if (!stats) return fields;

  return fields.map((field) => {
    switch (fieldKind(field)) {
      case 'repos': {
        if (!Number.isFinite(stats.publicRepos)) return field;
        const stars = stats.starsLoaded ? stats.stars : field.value.trim().match(REPOS_RE)[1];
        return { ...field, value: `${stats.publicRepos} | Stars: ${stars}` };
      }
      case 'followers':
        if (!Number.isFinite(stats.followers) || !Number.isFinite(stats.following)) return field;
        return { ...field, value: `${stats.followers} | Following: ${stats.following}` };
      case 'uptime':
        return isAccountUptime(field.value, stats.createdAt, now)
          ? { ...field, value: stats.uptime }
          : field;
      default:
        return field;
    }
  });
}
