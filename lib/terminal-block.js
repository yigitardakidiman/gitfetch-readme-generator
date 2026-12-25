/**
 * Clickable terminal text block for GitHub READMEs.
 *
 * GitHub disables links inside embedded SVGs but keeps them inside `<pre>`,
 * so a small script is turned into aligned terminal text with real links:
 *
 *   $ ls projects/                               -> bold command line
 *   [GitFetch](https://example.com) :: README cards -> name ..... description
 *   Any other text with [links](https://...)     -> printed as is
 */

import { extractClickableLinks, isSafeHref } from './link-dock.js';
import { TERMINAL_BLOCK_LIMIT } from './limits.js';

const LINK_RE = /\[([^\[\]\n]+)\]\(([^()\s]+)\)/g;
const ROW_RE = /^(.+?)\s+::\s+(.+)$/;
const MIN_DOTS = 3;

export function escapeHtml(text) {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Split text into plain and linked parts. Unsafe links stay plain text. */
function parseInline(text) {
  const parts = [];
  let last = 0;
  for (const match of text.matchAll(LINK_RE)) {
    const [raw, label, href] = match;
    if (!isSafeHref(href)) continue;
    if (match.index > last) parts.push({ text: text.slice(last, match.index) });
    parts.push({ text: label, href });
    last = match.index + raw.length;
  }
  if (last < text.length) parts.push({ text: text.slice(last) });
  return parts;
}

const widthOf = (parts) => [...parts.map((part) => part.text).join('')].length;

/**
 * Parse a terminal script into command, text and dotted row lines.
 */
export function parseTerminalScript(script) {
  if (typeof script !== 'string' || !script.trim()) return [];

  const lines = script
    .slice(0, TERMINAL_BLOCK_LIMIT)
    .replace(/\r\n?/g, '\n')
    .replace(/^\n+|\s+$/g, '')
    .split('\n')
    .map((rawLine) => {
      const line = rawLine.trimEnd();
      if (/^\$\s/.test(line)) return { type: 'command', parts: parseInline(line) };
      const row = line.match(ROW_RE);
      if (!row) return { type: 'text', parts: parseInline(line) };
      return { type: 'row', name: parseInline(row[1]), value: parseInline(row[2]) };
    });

  const nameWidth = Math.max(0, ...lines.map((line) => (line.name ? widthOf(line.name) : 0)));
  return lines.map((line) =>
    line.type === 'row'
      ? { ...line, dots: '.'.repeat(nameWidth - widthOf(line.name) + MIN_DOTS) }
      : line
  );
}

function renderParts(parts) {
  return parts
    .map(({ text, href }) =>
      href ? `<a href="${escapeHtml(href)}">${escapeHtml(text)}</a>` : escapeHtml(text)
    )
    .join('');
}

/**
 * Convert a terminal script to a `<pre>` block that stays clickable on GitHub.
 */
export function buildTerminalBlock(script) {
  const lines = parseTerminalScript(script);
  if (lines.length === 0) return '';

  const html = lines.map((line) => {
    if (line.type === 'command') return `<b>${renderParts(line.parts)}</b>`;
    if (line.type === 'text') return renderParts(line.parts);
    return `${renderParts(line.name)} ${line.dots} ${renderParts(line.value)}`;
  });
  return `<pre>\n${html.join('\n')}\n</pre>`;
}

/**
 * Starter script built from the links already present in the Studio fields.
 */
export function createTerminalScript(fields) {
  const contact = extractClickableLinks(fields).map(({ label, href }) => {
    const text = href.replace(/^mailto:/, '').replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');
    return `${label} :: [${text}](${href})`;
  });

  const script = [
    '$ whoami',
    'A short line about you.',
    '',
    '$ ls projects/',
    '[Project name](https://github.com/username/project) :: what it does'
  ];
  if (contact.length > 0) script.push('', '$ cat contact.txt', ...contact);
  return script.join('\n');
}
