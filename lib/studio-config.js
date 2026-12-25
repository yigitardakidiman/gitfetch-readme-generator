import { COLOR_THEMES } from './presets.js';
import { CHAR_SETS } from './ascii-engine.js';
import { PRESET_ASCII_LIBRARY } from './ascii-presets.js';
import { ASCII_LIMITS, ASCII_WIDTH, FIELD_LIMITS, TERMINAL_BLOCK_LIMIT } from './limits.js';

export const STUDIO_DRAFT_STORAGE_KEY = 'gitfetch_studio_draft_v1';

const HEX_COLOR_RE = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;
const THEME_COLOR_KEYS = ['bg', 'cardBg', 'text', 'title', 'key', 'value', 'ascii', 'separator'];
const BOOLEAN_KEYS = [
  'animateCursor',
  'animateTypewriter',
  'animateFade',
  'customThemeEnabled',
  'includeLinkDock',
  'includeRepoLink',
  'invert',
  'autoEnhance',
  'autoCrop',
  'dither'
];

let fieldIdCounter = 0;

/**
 * Generate a unique stable identifier for a Studio field row.
 */
export function createFieldId() {
  fieldIdCounter += 1;
  return `f_${Date.now().toString(36)}_${fieldIdCounter}`;
}

/**
 * Ensure every valid field row object carries a stable string id.
 */
export function ensureFieldIds(fields, deterministicPrefix = null) {
  if (!Array.isArray(fields)) return [];
  const valid = fields.filter((f) => f && typeof f === 'object' && !Array.isArray(f));
  return valid.map((f, idx) => ({
    id:
      typeof f.id === 'string' && f.id.trim()
        ? f.id
        : deterministicPrefix
          ? `${deterministicPrefix}-${idx}`
          : createFieldId(),
    key: typeof f.key === 'string' ? f.key : '',
    value: typeof f.value === 'string' ? f.value : ''
  }));
}

/**
 * Strip UI-only row ids before serializing fields into API URLs or exports.
 */
export function stripFieldIds(fields) {
  return (Array.isArray(fields) ? fields : []).map((f) => ({
    key: typeof f?.key === 'string' ? f.key : '',
    value: typeof f?.value === 'string' ? f.value : ''
  }));
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function sanitizeSingleLine(value, maxLen) {
  if (typeof value !== 'string') return '';
  return value.replace(/[\r\n]/g, ' ').slice(0, maxLen);
}

/**
 * Validate and sanitize imported or draft Studio JSON payloads.
 */
export function sanitizeStudioConfig(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return null;
  }

  const statePatch = {};

  if (typeof raw.headerTitle === 'string') {
    statePatch.headerTitle = sanitizeSingleLine(raw.headerTitle, 120);
  }
  if (typeof raw.headerSeparator === 'string') {
    statePatch.headerSeparator = sanitizeSingleLine(raw.headerSeparator, 120);
  }

  if (typeof raw.terminalScript === 'string') {
    statePatch.terminalScript = raw.terminalScript
      .replace(/\r\n?/g, '\n')
      .slice(0, TERMINAL_BLOCK_LIMIT);
  }

  for (const key of BOOLEAN_KEYS) {
    if (typeof raw[key] === 'boolean') {
      statePatch[key] = raw[key];
    }
  }

  if (
    typeof raw.themeKey === 'string' &&
    Object.prototype.hasOwnProperty.call(COLOR_THEMES, raw.themeKey)
  ) {
    statePatch.themeKey = raw.themeKey;
  }

  if (
    typeof raw.charSetKey === 'string' &&
    Object.prototype.hasOwnProperty.call(CHAR_SETS, raw.charSetKey)
  ) {
    statePatch.charSetKey = raw.charSetKey;
  }

  if (
    typeof raw.activeAsciiPreset === 'string' &&
    (raw.activeAsciiPreset === 'default' ||
      raw.activeAsciiPreset === 'github' ||
      raw.activeAsciiPreset === 'custom' ||
      Object.prototype.hasOwnProperty.call(PRESET_ASCII_LIBRARY, raw.activeAsciiPreset))
  ) {
    statePatch.activeAsciiPreset = raw.activeAsciiPreset;
  }

  if (Number.isFinite(raw.asciiWidth)) {
    statePatch.asciiWidth = Math.round(clamp(raw.asciiWidth, ASCII_WIDTH.min, ASCII_WIDTH.max));
  }
  if (Number.isFinite(raw.customFontSize)) {
    statePatch.customFontSize =
      raw.customFontSize <= 0 ? 0 : clamp(raw.customFontSize, 4, 20);
  }
  if (Number.isFinite(raw.contrast)) {
    statePatch.contrast = clamp(raw.contrast, 0.3, 3.0);
  }
  if (Number.isFinite(raw.brightness)) {
    statePatch.brightness = clamp(raw.brightness, -100, 100);
  }
  if (Number.isFinite(raw.edgeSharpen)) {
    statePatch.edgeSharpen = clamp(raw.edgeSharpen, 0, 1);
  }
  if (Number.isFinite(raw.bgThreshold)) {
    statePatch.bgThreshold = clamp(raw.bgThreshold, 0, 100);
  }

  if (raw.customTheme && typeof raw.customTheme === 'object' && !Array.isArray(raw.customTheme)) {
    const cleanedTheme = {};
    for (const key of THEME_COLOR_KEYS) {
      const val = raw.customTheme[key];
      if (typeof val === 'string' && HEX_COLOR_RE.test(val.trim())) {
        cleanedTheme[key] = val.trim();
      }
    }
    if (
      Array.isArray(raw.customTheme.dots) &&
      raw.customTheme.dots.length === 3 &&
      raw.customTheme.dots.every((d) => typeof d === 'string' && HEX_COLOR_RE.test(d.trim()))
    ) {
      cleanedTheme.dots = raw.customTheme.dots.map((d) => d.trim());
    }
    if (Object.keys(cleanedTheme).length > 0) {
      statePatch.customTheme = cleanedTheme;
    }
  }

  if (Array.isArray(raw.fields)) {
    const cleanedFields = raw.fields
      .slice(0, FIELD_LIMITS.count)
      .filter((f) => f && typeof f === 'object' && !Array.isArray(f))
      .map((f) => ({
        key: sanitizeSingleLine(f.key, FIELD_LIMITS.key),
        value: sanitizeSingleLine(f.value, FIELD_LIMITS.value)
      }));
    statePatch.fields = ensureFieldIds(cleanedFields);
  }

  let asciiLines = null;
  if (Array.isArray(raw.asciiLines)) {
    const cleanedLines = raw.asciiLines
      .slice(0, ASCII_LIMITS.lines)
      .filter((line) => typeof line === 'string')
      .map((line) => line.replace(/[\r\n]/g, '').slice(0, ASCII_LIMITS.columns));
    if (cleanedLines.length > 0) {
      asciiLines = cleanedLines;
    }
  }

  if (Object.keys(statePatch).length === 0 && !asciiLines) {
    return null;
  }

  return { statePatch, asciiLines };
}
