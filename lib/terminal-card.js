/**
 * Clickable terminal card for GitHub READMEs.
 *
 * GitHub disables links inside an SVG image, so the card is cut into horizontal
 * slices. Every line with a link becomes its own linked image, and the slices
 * stack without gaps to look like one card.
 */

import { COLOR_THEMES } from './presets.js';
import { DEFAULT_FONT_FAMILY, sanitizeTheme } from './svg-exporter.js';
import { escapeHtml, parseTerminalScript } from './terminal-block.js';

const CARD = { width: 913, header: 36, padding: 24, fontSize: 15, lineHeight: 27 };

// Every slice is its own image, so the typing order comes from delays that count
// lines across the whole card.
const TYPING = { start: 1, step: 0.16, duration: 0.32 };
const TYPING_STYLE =
  '<style>@keyframes type{to{transform:scaleX(0)}}' +
  `.mask{transform-box:fill-box;transform-origin:right;animation:type ${TYPING.duration}s forwards}` +
  '@media (prefers-reduced-motion:reduce){.mask{display:none}}</style>';

const partsOf = (line) => (line.type === 'row' ? [...line.name, ...line.value] : line.parts);
const textOf = (parts) => parts.map((part) => part.text).join('');
const plainText = (line) =>
  line.type === 'row' ? `${textOf(line.name)}: ${textOf(line.value)}` : textOf(line.parts);

const lengthOf = (line) =>
  [...textOf(partsOf(line))].length + (line.dots ? line.dots.length + 2 : 0);

function tspans(parts, color, extra = '') {
  return parts
    .map(({ text, href }) => {
      const underline = href ? ' text-decoration="underline"' : '';
      return `<tspan fill="${color}"${extra}${underline}>${escapeHtml(text).replace(/ /g, '&#160;')}</tspan>`;
    })
    .join('');
}

function lineMarkup(line, theme) {
  if (line.type === 'command') return tspans(line.parts, theme.title, ' font-weight="bold"');
  if (line.type === 'text') return tspans(line.parts, theme.text);
  return (
    tspans(line.name, theme.key, ' font-weight="600"') +
    tspans([{ text: ` ${line.dots} ` }], theme.separator) +
    tspans(line.value, theme.value)
  );
}

/**
 * Build the card as `{ svg, href, alt }` slices, top to bottom.
 */
export function buildTerminalCardSlices(script, options = {}) {
  const lines = parseTerminalScript(script);
  if (lines.length === 0) return [];

  const { themeKey = 'dracula', customTheme = null, title = 'README.md', animateTypewriter = false } = options;
  const baseTheme = Object.hasOwn(COLOR_THEMES, themeKey)
    ? COLOR_THEMES[themeKey]
    : COLOR_THEMES.dracula;
  const theme = { ...COLOR_THEMES.dracula, ...sanitizeTheme(customTheme, baseTheme) };

  const { header, padding, fontSize, lineHeight } = CARD;
  const longest = Math.max(...lines.map(lengthOf));
  const width = Math.max(CARD.width, Math.ceil(longest * fontSize * 0.6 + padding * 2));
  const height = header + padding * 2 + lines.length * lineHeight;
  const topOf = (index) => header + padding + index * lineHeight;

  // Blank lines take no time, so typing never pauses between sections.
  let typed = 0;
  const typingOrder = lines.map((line) => (lengthOf(line) > 0 ? typed++ : null));

  const typingMask = (index) => {
    if (!animateTypewriter || typingOrder[index] === null) return '';
    const length = lengthOf(lines[index]);
    const maskWidth = Math.min(width - padding - 1, Math.ceil(length * fontSize * 0.6 + 6));
    const delay = (TYPING.start + typingOrder[index] * TYPING.step).toFixed(2);
    return `<rect class="mask" x="${padding - 1}" y="${topOf(index)}" width="${maskWidth}" height="${lineHeight}" fill="${theme.cardBg}" style="animation-delay:${delay}s;animation-timing-function:steps(${Math.min(40, length)})"/>`;
  };

  // Neighbouring lines without a link share one slice.
  const groups = [];
  lines.forEach((line, index) => {
    const href = partsOf(line).find((part) => part.href)?.href ?? null;
    const previous = groups.at(-1);
    if (!href && previous && !previous.href) previous.end = index;
    else groups.push({ href, start: index, end: index });
  });

  // The title bar and the bottom edge stay out of the linked lines.
  if (groups[0].href) groups.unshift({ href: null, start: 0, end: -1 });
  if (groups.at(-1).href) groups.push({ href: null, start: lines.length, end: lines.length - 1 });

  const frame =
    `<rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="12" fill="${theme.cardBg}" stroke="#30363d"/>`;
  const titleBar =
    `<path d="M0 12Q0 0 12 0L${width - 12} 0Q${width} 0 ${width} 12L${width} ${header}L0 ${header}Z" fill="${theme.bg}"/>` +
    theme.dots.map((dot, i) => `<circle cx="${20 + i * 18}" cy="18" r="6" fill="${dot}"/>`).join('') +
    `<text x="${width / 2}" y="22" text-anchor="middle" font-size="12" font-weight="500" fill="${theme.separator}">${escapeHtml(title)}</text>`;

  return groups.map(({ href, start, end }, i) => {
    const top = i === 0 ? 0 : topOf(start);
    const bottom = i === groups.length - 1 ? height : topOf(end + 1);
    const own = lines.slice(start, end + 1);
    const text = own
      .map((line, offset) => {
        const markup = lineMarkup(line, theme);
        const y = topOf(start + offset) + lineHeight / 2 + fontSize * 0.33;
        return (
          markup &&
          `<text x="${padding}" y="${y.toFixed(1)}" xml:space="preserve">${markup}</text>${typingMask(start + offset)}`
        );
      })
      .join('');

    return {
      href,
      alt: own.map(plainText).filter(Boolean).join(' '),
      svg:
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 ${top} ${width} ${bottom - top}" width="${width}" height="${bottom - top}" preserveAspectRatio="none" font-family="${escapeHtml(DEFAULT_FONT_FAMILY)}" font-size="${fontSize}">` +
        `${text.includes('class="mask"') ? TYPING_STYLE : ''}${frame}${i === 0 ? titleBar : ''}${text}</svg>`
    };
  });
}

/**
 * Build the README HTML for slices served at `sources` (same order).
 *
 * Right-aligned images float, which removes the line gaps GitHub would
 * otherwise leave between them at every screen width.
 */
export function buildTerminalCardHtml(slices, sources) {
  if (slices.length === 0) return '';
  const images = slices.map(({ href, alt }, i) => {
    const image = `<img align="right" width="100%" src="${escapeHtml(sources[i])}" alt="${escapeHtml(alt)}">`;
    return href ? `<a href="${escapeHtml(href)}">${image}</a>` : image;
  });
  return `<p>\n${images.join('\n')}\n</p>\n<br clear="all">`;
}
