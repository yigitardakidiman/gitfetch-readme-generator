import { generateLinkBadgeSvg } from '../../../lib/link-dock.js';

export const runtime = 'nodejs';

const CUSTOM_COLOR_KEYS = ['cardBg', 'separator', 'title', 'key', 'value'];

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const label = searchParams.get('label') || 'Link';
  const themeKey = searchParams.get('theme') || 'dracula';

  const customTheme = {};
  let hasCustomTheme = false;
  for (const colorKey of CUSTOM_COLOR_KEYS) {
    const value = searchParams.get(colorKey);
    if (value) {
      customTheme[colorKey] = value;
      hasCustomTheme = true;
    }
  }

  const svg = generateLinkBadgeSvg({
    label,
    themeKey,
    customTheme: hasCustomTheme ? customTheme : null
  });

  return new Response(svg, {
    status: 200,
    headers: {
      'Content-Type': 'image/svg+xml;charset=utf-8',
      'Cache-Control': 'public, max-age=86400, s-maxage=604800',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline';"
    }
  });
}
