import { fetchGitHubUser } from '../../../lib/github-api.js';
import { analyzeImageForAscii, CHAR_SETS, getDefaultAsciiAvatar, rgbaToAscii } from '../../../lib/ascii-engine.js';
import { PRESET_ASCII_LIBRARY } from '../../../lib/ascii-presets.js';
import { buildStatsLines } from '../../../lib/neofetch-builder.js';
import { COLOR_THEMES } from '../../../lib/presets.js';
import { generateSvgCard } from '../../../lib/svg-exporter.js';
import { decodeConfigParam } from '../../../lib/config-decode.js';
import { isPlaceholderUser } from '../../../lib/header-title.js';
import { hasLiveFields, isGitHubTitle, refreshLiveFields } from '../../../lib/live-stats.js';
import { ASCII_LIMITS, FIELD_LIMITS, clampAsciiWidth, limitAsciiLines, limitFields } from '../../../lib/limits.js';
import { PNG } from 'pngjs';
import jpeg from 'jpeg-js';

export const runtime = 'nodejs';

const MAX_CONFIG_LENGTH = 65536;
const MAX_ASCII_LINES = ASCII_LIMITS.lines;
const MAX_ASCII_LINE_LENGTH = ASCII_LIMITS.columns;
const MAX_FIELDS = FIELD_LIMITS.count;
const MAX_KEY_LENGTH = FIELD_LIMITS.key;
const MAX_VALUE_LENGTH = FIELD_LIMITS.value;
const MAX_TITLE_LENGTH = 120;
// GitHub API responses are reused for this long, in seconds.
const GITHUB_REVALIDATE = 3600;
// Studio cards already carry values to show, so a slow API must not hold them up.
const LIVE_STATS_TIMEOUT_MS = 3000;
const CARD_MAX_AGE = 3600;
// Cards drawn while GitHub was unavailable should be replaced soon.
const DEGRADED_CARD_MAX_AGE = 300;
const GITHUB_USERNAME_RE = /^[a-zA-Z0-9_-]{1,39}$/;

function parseClampedNumber(raw, defaultVal, min, max, isInt = false) {
  if (raw === null || raw === undefined || raw === '') return defaultVal;
  const parsed = isInt ? parseInt(raw, 10) : parseFloat(raw);
  if (!Number.isFinite(parsed)) return defaultVal;
  return Math.min(max, Math.max(min, parsed));
}

function parseOptionalClampedNumber(raw, min, max, isInt = false) {
  if (raw === null || raw === undefined || raw === '') return undefined;
  const parsed = isInt ? parseInt(raw, 10) : parseFloat(raw);
  if (!Number.isFinite(parsed)) return undefined;
  return Math.min(max, Math.max(min, parsed));
}

function sanitizeSingleLine(value, maxLen) {
  if (typeof value !== 'string') return '';
  return value.replace(/[\r\n]/g, ' ').slice(0, maxLen);
}

function sanitizeUsername(raw) {
  if (typeof raw !== 'string') return null;
  const cleaned = raw.trim().replace(/^@/, '');
  return GITHUB_USERNAME_RE.test(cleaned) ? cleaned : null;
}

async function fetchAvatarAscii(avatarUrl, width = 54, asciiOptions = {}) {
  try {
    const targetUrl = avatarUrl.includes('githubusercontent.com')
      ? (avatarUrl.includes('?') ? `${avatarUrl}&s=200` : `${avatarUrl}?s=200`)
      : avatarUrl;

    const res = await fetch(targetUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'image/png,image/jpeg,image/*;q=0.9'
      }
    });

    if (!res.ok) return null;
    const arrayBuffer = await res.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    let decoded = null;

    // 1. Try PNG decoding
    try {
      const png = PNG.sync.read(buffer);
      if (png && png.width && png.height && png.data) {
        decoded = { width: png.width, height: png.height, data: png.data };
      }
    } catch (_) {}

    // 2. Try JPEG decoding if PNG failed
    if (!decoded) {
      try {
        const jpg = jpeg.decode(buffer, { useTolerantDecoder: true, maxMemoryUsageInMB: 512 });
        if (jpg && jpg.width && jpg.height && jpg.data) {
          decoded = { width: jpg.width, height: jpg.height, data: jpg.data };
        }
      } catch (_) {}
    }

    if (decoded && decoded.data) {
      const tuned = analyzeImageForAscii(decoded.data, decoded.width, decoded.height);
      const smart = tuned?.params || {};
      return rgbaToAscii(decoded.data, decoded.width, decoded.height, {
        width,
        autoEnhance: asciiOptions.autoEnhance !== undefined ? asciiOptions.autoEnhance : true,
        autoCrop: asciiOptions.autoCrop !== undefined ? asciiOptions.autoCrop : true,
        edgeSharpen: asciiOptions.edgeSharpen !== undefined ? asciiOptions.edgeSharpen : (smart.edgeSharpen ?? 0.4),
        contrast: asciiOptions.contrast !== undefined ? asciiOptions.contrast : (smart.contrast ?? 1.2),
        brightness: asciiOptions.brightness !== undefined ? asciiOptions.brightness : (smart.brightness ?? 0),
        charSetKey: asciiOptions.charSetKey || smart.charSetKey || 'detailed',
        invert: !!asciiOptions.invert,
        dither: !!asciiOptions.dither,
        bgThreshold: asciiOptions.bgThreshold !== undefined ? asciiOptions.bgThreshold : (smart.bgThreshold ?? 0)
      });
    }
  } catch (e) {
    console.warn("Failed to convert avatar to ASCII on server:", e);
  }
  return null;
}

async function fetchLiveStats(user) {
  try {
    return await fetchGitHubUser(user, {
      revalidate: GITHUB_REVALIDATE,
      signal: AbortSignal.timeout(LIVE_STATS_TIMEOUT_MS),
      includeSocial: false
    });
  } catch (e) {
    console.warn(`Live stats unavailable for ${user}, using config values:`, e?.message || e);
    return null;
  }
}

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const user = sanitizeUsername(searchParams.get('user') || searchParams.get('username'));
  const rawThemeKey = searchParams.get('theme') || 'dracula';
  const themeKey = Object.prototype.hasOwnProperty.call(COLOR_THEMES, rawThemeKey) ? rawThemeKey : 'dracula';
  const rawPresetAsciiKey = searchParams.get('presetAscii');
  const presetAsciiKey =
    rawPresetAsciiKey && Object.prototype.hasOwnProperty.call(PRESET_ASCII_LIBRARY, rawPresetAsciiKey)
      ? rawPresetAsciiKey
      : null;
  const rawFontSize = searchParams.get('fontSize');
  const fontSize =
    rawFontSize !== null && rawFontSize !== ''
      ? parseClampedNumber(rawFontSize, undefined, 4, 20, false)
      : undefined;
  const configParam = searchParams.get('config');

  const userWidthParam = searchParams.get('asciiWidth') || searchParams.get('width');
  const targetAsciiWidth = clampAsciiWidth(userWidthParam);

  const edgeSharpenParam = parseOptionalClampedNumber(searchParams.get('edgeSharpen'), 0, 1, false);
  const contrastParam = parseOptionalClampedNumber(searchParams.get('contrast'), 0.3, 3.0, false);
  const brightnessParam = parseOptionalClampedNumber(searchParams.get('brightness'), -100, 100, false);
  const rawCharSet = searchParams.get('charSetKey') || searchParams.get('charSet');
  const charSetKeyParam =
    rawCharSet && Object.prototype.hasOwnProperty.call(CHAR_SETS, rawCharSet)
      ? rawCharSet
      : undefined;
  const invertParam = searchParams.get('invert') === 'true' || searchParams.get('invert') === '1';
  const ditherParam = searchParams.get('dither') === 'true' || searchParams.get('dither') === '1';
  const bgThresholdParam = parseOptionalClampedNumber(searchParams.get('bgThreshold'), 0, 100, false);
  const rawAutoEnhance = searchParams.get('autoEnhance');
  const autoEnhanceParam = rawAutoEnhance === 'false' || rawAutoEnhance === '0' ? false : true;
  const rawAutoCrop = searchParams.get('autoCrop');
  const autoCropParam = rawAutoCrop === 'false' || rawAutoCrop === '0' ? false : true;

  const asciiOptions = {
    edgeSharpen: edgeSharpenParam,
    contrast: contrastParam,
    brightness: brightnessParam,
    charSetKey: charSetKeyParam,
    invert: invertParam,
    autoEnhance: autoEnhanceParam,
    autoCrop: autoCropParam,
    dither: ditherParam,
    bgThreshold: bgThresholdParam
  };

  let title = user ? `${user}@github` : 'username@hostname';
  let customSeparator = null;
  let asciiLines = getDefaultAsciiAvatar();

  if (presetAsciiKey && PRESET_ASCII_LIBRARY[presetAsciiKey]) {
    asciiLines = PRESET_ASCII_LIBRARY[presetAsciiKey].lines;
  }

  let fields = [
    { key: "OS", value: "Windows 11, macOS 15, Linux" },
    { key: "Uptime", value: "4 years, 7 months" },
    { key: "Host", value: "Full-Stack Developer" },
    { key: "", value: "" },
    { key: "Languages", value: "TypeScript, Python, Rust, Go" },
    { key: "SECTION: Contact", value: "Contact" },
    { key: "Website", value: "https://your-website.dev" },
    { key: "SECTION: GitHub Stats", value: "GitHub Stats" },
    { key: "Repos", value: "42 | Stars: 156" }
  ];

  let customTheme = null;
  let githubDegraded = false;

  // Attempt to load compressed custom config from URL parameter
  if (configParam) {
    if (configParam.length > MAX_CONFIG_LENGTH) {
      console.warn("SVG config param exceeds maximum allowed size.");
    } else {
      try {
        const decodedString = decodeConfigParam(configParam, MAX_CONFIG_LENGTH);
        if (decodedString === null) {
          console.warn("SVG config could not be decoded or exceeds maximum allowed size.");
        } else {
          const decoded = JSON.parse(decodedString);
          if (!decoded || typeof decoded !== 'object' || Array.isArray(decoded)) {
            console.warn("Invalid SVG config JSON structure.");
          } else {
            let loadedCustomAscii = false;
            if (Array.isArray(decoded.asciiLines)) {
              const sanitizedLines = decoded.asciiLines
                .slice(0, MAX_ASCII_LINES)
                .map((line) => (typeof line === 'string' ? line.replace(/[\r\n]/g, '').slice(0, MAX_ASCII_LINE_LENGTH) : ''));
              if (sanitizedLines.length > 0) {
                asciiLines = sanitizedLines;
                loadedCustomAscii = true;
              }
            }
            if (Array.isArray(decoded.fields)) {
              fields = decoded.fields
                .slice(0, MAX_FIELDS)
                .filter((f) => f && typeof f === 'object' && !Array.isArray(f))
                .map((f) => ({
                  key: sanitizeSingleLine(f.key, MAX_KEY_LENGTH),
                  value: sanitizeSingleLine(f.value, MAX_VALUE_LENGTH)
                }));
            }
            if (typeof decoded.headerTitle === 'string') {
              const cleanTitle = sanitizeSingleLine(decoded.headerTitle, MAX_TITLE_LENGTH);
              if (cleanTitle.trim()) {
                title = cleanTitle;
              }
            }
            if (typeof decoded.headerSeparator === 'string') {
              const cleanSep = sanitizeSingleLine(decoded.headerSeparator, MAX_TITLE_LENGTH);
              if (cleanSep.trim()) {
                customSeparator = cleanSep;
              }
            }
            if (decoded.customTheme && typeof decoded.customTheme === 'object' && !Array.isArray(decoded.customTheme)) {
              customTheme = decoded.customTheme;
            }

            // Older Studio URLs carry user=username for an untouched title and
            // user=user for a blank one. Neither names the card's owner.
            const configTitle = typeof decoded.headerTitle === 'string' ? decoded.headerTitle : title;
            const configUser = isPlaceholderUser(user) || !configTitle.trim() ? null : user;

            const needsAvatar = !loadedCustomAscii && !presetAsciiKey && configUser;
            const needsLiveStats =
              Array.isArray(decoded.fields) &&
              isGitHubTitle(configTitle, configUser) &&
              hasLiveFields(fields);
            const [serverAscii, liveStats] = await Promise.all([
              needsAvatar
                ? fetchAvatarAscii(`https://github.com/${user}.png?size=200`, targetAsciiWidth, asciiOptions)
                : null,
              needsLiveStats ? fetchLiveStats(user) : null
            ]);
            if (serverAscii && serverAscii.length > 0) asciiLines = serverAscii;
            if (needsLiveStats) {
              fields = refreshLiveFields(fields, liveStats);
              githubDegraded = !liveStats?.starsLoaded;
            }
          }
        }
      } catch (e) {
        console.warn("Could not decode SVG config param:", e);
      }
    }
  } else if (user) {
    try {
      const data = await fetchGitHubUser(user, { revalidate: GITHUB_REVALIDATE });
      githubDegraded = !data.starsLoaded;
      title = `${data.username}@github`;

      const profileFields = [];
      if (data.name && data.name !== data.username) {
        profileFields.push({ key: 'Name', value: sanitizeSingleLine(data.name, MAX_VALUE_LENGTH) });
      }
      if (data.bio) {
        profileFields.push({ key: 'Bio', value: sanitizeSingleLine(data.bio, MAX_VALUE_LENGTH) });
      }
      if (data.uptime) {
        profileFields.push({ key: 'Uptime', value: sanitizeSingleLine(data.uptime, MAX_VALUE_LENGTH) });
      }
      if (data.company && data.company !== 'Freelance / Open Source') {
        profileFields.push({ key: 'Host', value: sanitizeSingleLine(data.company, MAX_VALUE_LENGTH) });
      }
      if (data.languages) {
        profileFields.push({ key: 'Languages', value: sanitizeSingleLine(data.languages, MAX_VALUE_LENGTH) });
      }
      if (data.location && data.location !== 'Earth') {
        profileFields.push({ key: 'Location', value: sanitizeSingleLine(data.location, MAX_VALUE_LENGTH) });
      }

      const contactFields = [];
      if (data.email) {
        contactFields.push({ key: 'Email', value: sanitizeSingleLine(data.email, MAX_VALUE_LENGTH) });
      }
      if (data.blog) {
        contactFields.push({ key: 'Website', value: sanitizeSingleLine(data.blog, MAX_VALUE_LENGTH) });
      }
      if (data.linkedin) {
        contactFields.push({ key: 'LinkedIn', value: sanitizeSingleLine(data.linkedin, MAX_VALUE_LENGTH) });
      }
      if (data.twitter) {
        contactFields.push({ key: 'Twitter/X', value: `@${sanitizeSingleLine(data.twitter, MAX_VALUE_LENGTH)}` });
      }

      fields = [...profileFields];
      if (contactFields.length > 0) {
        if (fields.length > 0) fields.push({ key: '', value: '' });
        fields.push({ key: 'SECTION: Contact', value: 'Contact' });
        fields.push(...contactFields);
      }
      if (fields.length > 0) fields.push({ key: '', value: '' });
      fields.push(
        { key: 'SECTION: GitHub Stats', value: 'GitHub Stats' },
        { key: 'Repos', value: `${data.publicRepos} | Stars: ${data.stars}` },
        { key: 'Followers', value: `${data.followers} | Following: ${data.following}` }
      );

      if (!presetAsciiKey && data.avatarUrl) {
        const serverAscii = await fetchAvatarAscii(data.avatarUrl, targetAsciiWidth, asciiOptions);
        if (serverAscii && serverAscii.length > 0) {
          asciiLines = serverAscii;
        }
      }
    } catch (e) {
      githubDegraded = true;
      console.warn("API route GitHub fetch fallback:", e);
    }
  }

  const animateParam = searchParams.get('animate');
  const cursorParam = searchParams.get('cursor');
  const fadeParam = searchParams.get('fade');
  const typewriterParam = searchParams.get('typewriter');

  const animateCursor = cursorParam === 'true' || cursorParam === '1' || animateParam === 'true' || animateParam === '1';
  const animateFade = fadeParam === 'true' || fadeParam === '1';
  const animateTypewriter = typewriterParam === 'true' || typewriterParam === '1' || animateParam === 'true' || animateParam === '1';

  const separator = customSeparator || "-".repeat(title.length);
  const statsLines = buildStatsLines(title, separator, [{ name: "", fields: limitFields(fields) }]);

  const svgContent = generateSvgCard(limitAsciiLines(asciiLines), statsLines, {
    themeKey,
    customTheme,
    fontSize,
    animateCursor,
    animateFade,
    animateTypewriter
  });

  const maxAge = githubDegraded ? DEGRADED_CARD_MAX_AGE : CARD_MAX_AGE;

  return new Response(svgContent, {
    headers: {
      'Content-Type': 'image/svg+xml;charset=utf-8',
      'Cache-Control': `public, max-age=${maxAge}, s-maxage=${maxAge}`,
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline';",
    },
  });
}
