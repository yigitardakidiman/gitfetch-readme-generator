/**
 * Clickable Terminal Link Dock utilities for GitHub READMEs.
 * Extracts safe clickable URLs from Studio fields, generates terminal-themed
 * SVG badge buttons, builds `/api/badge` URLs, and formats HTML/Markdown snippets.
 */

import { COLOR_THEMES } from './presets.js';
import { sanitizeTheme } from './svg-exporter.js';

const HEX_COLOR_RE = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;
const EMAIL_VALUE_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const UNSAFE_URL_CHARS_RE = /[\s<>"\u0000-\u001f\u007f]/;

const LINKEDIN_KEY_RE = /linkedin/i;
const TWITTER_KEY_RE = /twitter|\bx\b/i;
const INSTAGRAM_KEY_RE = /instagram/i;
const GITHUB_KEY_RE = /github/i;
const YOUTUBE_KEY_RE = /youtube/i;
const EMAIL_KEY_RE = /email/i;

const LINKEDIN_SLUG_RE = /^[a-zA-Z0-9._-]{1,80}$/;
const TWITTER_HANDLE_RE = /^[a-zA-Z0-9_]{1,30}$/;
const INSTAGRAM_HANDLE_RE = /^[a-zA-Z0-9._]{1,30}$/;
const GITHUB_HANDLE_RE = /^[a-zA-Z0-9_-]{1,39}$/;
const YOUTUBE_HANDLE_RE = /^[a-zA-Z0-9._-]{1,50}$/;

const BADGE_CUSTOM_COLOR_KEYS = ['cardBg', 'separator', 'title', 'key', 'value'];
const BADGE_FONT_FAMILY = "Consolas, 'Fira Code', Monaco, 'Courier New', Courier, monospace";

function escapeXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function escapeHtmlAttr(str) {
  return String(str)
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeMarkdownText(str) {
  return String(str)
    .replace(/[\r\n]+/g, ' ')
    .replace(/([\[\]])/g, '\\$1');
}

function escapeMarkdownUrl(str) {
  return String(str)
    .replace(/\(/g, '%28')
    .replace(/\)/g, '%29');
}

function cleanLabel(rawKey, fallback, maxLen = 24) {
  if (typeof rawKey !== 'string') return fallback;
  const cleaned = rawKey
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .trim()
    .replace(/:+\s*$/, '')
    .replace(/\s{2,}/g, ' ')
    .trim()
    .slice(0, maxLen)
    .trim();
  return cleaned || fallback;
}

function cleanBadgeLabel(rawLabel) {
  if (typeof rawLabel !== 'string') return 'Link';
  const cleaned = rawLabel
    .replace(/[\r\n\t]+/g, ' ')
    // Control characters, plus two code points that XML does not allow.
    .replace(/[\u0000-\u001f\u007f\ufffe\uffff]/g, '')
    .trim()
    .slice(0, 32)
    // Drop half of a surrogate pair left by the cut.
    .replace(/[\uD800-\uDBFF]$/, '')
    .trim();
  return cleaned || 'Link';
}

function resolveSafeThemeKey(themeKey) {
  return typeof themeKey === 'string' && Object.prototype.hasOwnProperty.call(COLOR_THEMES, themeKey)
    ? themeKey
    : 'dracula';
}

function isSafeEmailAddress(value) {
  if (typeof value !== 'string' || !value) return false;
  if (UNSAFE_URL_CHARS_RE.test(value) || value.includes(':')) return false;
  return EMAIL_VALUE_RE.test(value);
}

export function isSafeHref(href) {
  if (typeof href !== 'string' || !href) return false;
  if (UNSAFE_URL_CHARS_RE.test(href)) return false;

  try {
    const parsed = new URL(href);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return Boolean(parsed.hostname);
    }
    if (parsed.protocol === 'mailto:') {
      const address = href.slice('mailto:'.length);
      return isSafeEmailAddress(address);
    }
    return false;
  } catch {
    return false;
  }
}

function normalizeHttpUrl(rawValue) {
  if (typeof rawValue !== 'string') return null;
  const trimmed = rawValue.trim();
  if (!/^https?:\/\//i.test(trimmed)) return null;
  if (UNSAFE_URL_CHARS_RE.test(trimmed)) return null;
  const normalized = trimmed.replace(/^https?:\/\//i, (match) => match.toLowerCase());
  return isSafeHref(normalized) ? normalized : null;
}

function detectExplicitUrlKind(key) {
  if (LINKEDIN_KEY_RE.test(key)) return { kind: 'linkedin', fallbackLabel: 'LinkedIn' };
  if (TWITTER_KEY_RE.test(key)) return { kind: 'twitter', fallbackLabel: 'Twitter' };
  if (INSTAGRAM_KEY_RE.test(key)) return { kind: 'instagram', fallbackLabel: 'Instagram' };
  if (GITHUB_KEY_RE.test(key)) return { kind: 'github', fallbackLabel: 'GitHub' };
  if (YOUTUBE_KEY_RE.test(key)) return { kind: 'youtube', fallbackLabel: 'YouTube' };
  return { kind: 'web', fallbackLabel: 'Website' };
}

/**
 * Extract safe, deduplicated clickable links from Studio profile fields.
 *
 * @param {Array<{ key?: string, value?: string }>} fields
 * @param {number} [maxLinks=8]
 * @returns {Array<{ id: string, label: string, href: string, kind: string }>}
 */
export function extractClickableLinks(fields, maxLinks = 8) {
  if (!Array.isArray(fields)) return [];
  const limit = Number.isFinite(maxLinks) ? Math.max(0, Math.floor(maxLinks)) : 8;
  if (limit === 0) return [];

  const links = [];
  const seen = new Set();

  for (const field of fields) {
    if (links.length >= limit) break;
    if (!field || typeof field !== 'object' || Array.isArray(field)) continue;

    const rawKey = typeof field.key === 'string' ? field.key.trim() : '';
    const rawValue = typeof field.value === 'string' ? field.value.trim() : '';

    if (!rawValue) continue;
    if (rawKey && (/^SECTION:/i.test(rawKey) || rawKey.startsWith('---'))) continue;

    let href = null;
    let kind = null;
    let label = null;

    // 1. Explicit http:// or https:// URL
    if (/^https?:\/\//i.test(rawValue)) {
      const safeUrl = normalizeHttpUrl(rawValue);
      if (safeUrl) {
        const detected = detectExplicitUrlKind(rawKey);
        href = safeUrl;
        kind = detected.kind;
        label = cleanLabel(rawKey, detected.fallbackLabel);
      }
    }
    // 2. Explicit mailto: scheme or email field / email address value
    else if (/^mailto:/i.test(rawValue)) {
      const address = rawValue.slice('mailto:'.length).trim();
      if (isSafeEmailAddress(address)) {
        href = `mailto:${address}`;
        kind = 'email';
        label = cleanLabel(rawKey, 'Email');
      }
    } else if (EMAIL_KEY_RE.test(rawKey) || EMAIL_VALUE_RE.test(rawValue)) {
      if (isSafeEmailAddress(rawValue)) {
        href = `mailto:${rawValue}`;
        kind = 'email';
        label = cleanLabel(rawKey, 'Email');
      }
    }
    // 3. LinkedIn handle or /in/ path
    else if (LINKEDIN_KEY_RE.test(rawKey)) {
      if (/^\/?in\//i.test(rawValue)) {
        const normalizedPath = rawValue.replace(/^\/+/, '').replace(/\/+$/, '');
        const slug = normalizedPath.slice(3);
        if (LINKEDIN_SLUG_RE.test(slug)) {
          href = `https://www.linkedin.com/in/${slug}`;
          kind = 'linkedin';
          label = cleanLabel(rawKey, 'LinkedIn');
        }
      } else if (LINKEDIN_SLUG_RE.test(rawValue)) {
        href = `https://www.linkedin.com/in/${rawValue}`;
        kind = 'linkedin';
        label = cleanLabel(rawKey, 'LinkedIn');
      }
    }
    // 4. Twitter / X handle
    else if (TWITTER_KEY_RE.test(rawKey)) {
      const handle = rawValue.replace(/^@/, '');
      if (TWITTER_HANDLE_RE.test(handle)) {
        href = `https://x.com/${handle}`;
        kind = 'twitter';
        label = cleanLabel(rawKey, 'Twitter');
      }
    }
    // 5. Instagram handle
    else if (INSTAGRAM_KEY_RE.test(rawKey)) {
      const handle = rawValue.replace(/^@/, '');
      if (INSTAGRAM_HANDLE_RE.test(handle)) {
        href = `https://instagram.com/${handle}`;
        kind = 'instagram';
        label = cleanLabel(rawKey, 'Instagram');
      }
    }
    // 6. GitHub handle
    else if (GITHUB_KEY_RE.test(rawKey)) {
      const handle = rawValue.replace(/^@/, '');
      if (GITHUB_HANDLE_RE.test(handle)) {
        href = `https://github.com/${handle}`;
        kind = 'github';
        label = cleanLabel(rawKey, 'GitHub');
      }
    }
    // 7. YouTube handle
    else if (YOUTUBE_KEY_RE.test(rawKey)) {
      const handle = rawValue.replace(/^@/, '');
      if (YOUTUBE_HANDLE_RE.test(handle)) {
        href = `https://youtube.com/@${handle}`;
        kind = 'youtube';
        label = cleanLabel(rawKey, 'YouTube');
      }
    }

    if (!href || !isSafeHref(href)) continue;

    const dedupKey = href.toLowerCase();
    if (seen.has(dedupKey)) continue;
    seen.add(dedupKey);

    const idx = links.length;
    links.push({
      id: `${kind}-${idx}`,
      label,
      href,
      kind
    });
  }

  return links;
}

/**
 * Render a 30px-tall terminal-styled SVG pill button matching the main terminal card palette.
 */
export function generateLinkBadgeSvg({
  label = 'Link',
  themeKey = 'dracula',
  customTheme = null
} = {}) {
  const safeThemeKey = resolveSafeThemeKey(themeKey);
  const baseTheme = COLOR_THEMES[safeThemeKey];
  const theme = sanitizeTheme(customTheme, baseTheme);

  const safeLabel = cleanBadgeLabel(label);
  const escapedLabel = escapeXml(safeLabel);
  const width = Math.max(76, Math.ceil(safeLabel.length * 7.4 + 46));
  const height = 30;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapedLabel}">
  <title>${escapedLabel}</title>
  <rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="6" fill="${theme.cardBg}" stroke="${theme.separator}" stroke-width="1" stroke-opacity="0.75" />
  <g font-family="${BADGE_FONT_FAMILY}">
    <text x="11" y="19.5" fill="${theme.title}" font-size="12" font-weight="700">&gt;</text>
    <text x="23" y="19.5" fill="${theme.key}" font-size="12" font-weight="600">${escapedLabel}</text>
    <text x="${width - 11}" y="19.5" text-anchor="end" fill="${theme.value}" font-size="11" font-weight="600">↗</text>
  </g>
</svg>`;
}

/**
 * Build the `/api/badge` URL for a clickable link button.
 */
export function buildLinkBadgeUrl(
  baseUrl,
  link,
  { themeKey = 'dracula', customTheme = null } = {}
) {
  const cleanBase = typeof baseUrl === 'string' ? baseUrl.replace(/\/+$/, '') : '';
  const rawLabel = typeof link === 'string' ? link : link?.label;
  const safeLabel = cleanBadgeLabel(rawLabel);
  const safeThemeKey = resolveSafeThemeKey(themeKey);

  const params = new URLSearchParams();
  params.set('label', safeLabel);
  params.set('theme', safeThemeKey);

  if (customTheme && typeof customTheme === 'object' && !Array.isArray(customTheme)) {
    for (const colorKey of BADGE_CUSTOM_COLOR_KEYS) {
      if (!Object.prototype.hasOwnProperty.call(customTheme, colorKey)) continue;
      const val = customTheme[colorKey];
      if (typeof val === 'string' && HEX_COLOR_RE.test(val.trim())) {
        params.set(colorKey, val.trim());
      }
    }
  }

  return `${cleanBase}/api/badge?${params.toString()}`;
}

/**
 * Build a ready-to-paste GitHub README embed snippet (HTML or Markdown),
 * optionally including the Clickable Terminal Link Dock directly below the card.
 * With `cardHref`, the card itself links to that page.
 */
export function buildReadmeEmbedSnippet({
  cardUrl = '',
  links = [],
  baseUrl = '',
  themeKey = 'dracula',
  customTheme = null,
  format = 'html',
  includeLinkDock = true,
  cardHref = ''
} = {}) {
  const safeCardUrlStr = typeof cardUrl === 'string' ? cardUrl : '';
  const safeCardHref = isSafeHref(cardHref) ? cardHref : '';
  const safeLinks =
    includeLinkDock && Array.isArray(links)
      ? links.filter((item) => item && typeof item === 'object' && isSafeHref(item.href))
      : [];

  const htmlImg = `<img src="${escapeHtmlAttr(safeCardUrlStr)}" alt="GitFetch Terminal" />`;
  const htmlCard = safeCardHref
    ? `<a href="${escapeHtmlAttr(safeCardHref)}">${htmlImg}</a>`
    : htmlImg;
  const mdImg = `![GitFetch Terminal](${escapeMarkdownUrl(safeCardUrlStr)})`;
  const mdCard = safeCardHref ? `[${mdImg}](${escapeMarkdownUrl(safeCardHref)})` : mdImg;

  if (!includeLinkDock || safeLinks.length === 0) {
    return format === 'html' ? htmlCard : mdCard;
  }

  if (format === 'html') {
    const linkLines = safeLinks.map((link) => {
      const badgeUrl = buildLinkBadgeUrl(baseUrl, link, { themeKey, customTheme });
      const safeHref = escapeHtmlAttr(link.href);
      const safeSrc = escapeHtmlAttr(badgeUrl);
      const safeAlt = escapeHtmlAttr(cleanBadgeLabel(link.label));
      return `  <a href="${safeHref}"><img src="${safeSrc}" alt="${safeAlt}" /></a>`;
    });

    return [
      '<p align="left">',
      `  ${htmlCard}<br />`,
      ...linkLines,
      '</p>'
    ].join('\n');
  }

  const mdBadges = safeLinks
    .map((link) => {
      const badgeUrl = buildLinkBadgeUrl(baseUrl, link, { themeKey, customTheme });
      const mdLabel = escapeMarkdownText(cleanBadgeLabel(link.label));
      return `[![${mdLabel}](${escapeMarkdownUrl(badgeUrl)})](${escapeMarkdownUrl(link.href)})`;
    })
    .join(' ');

  return `${mdCard}\n\n${mdBadges}`;
}
