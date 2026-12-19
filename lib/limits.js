export const ASCII_WIDTH = { min: 20, max: 140, default: 55 };
export const FIELD_LIMITS = { count: 100, key: 120, value: 400 };
const ASCII_LIMITS = { lines: 200, columns: 250 };

export function clampAsciiWidth(input) {
  const width = Number.parseInt(input, 10);
  return Number.isFinite(width)
    ? Math.min(ASCII_WIDTH.max, Math.max(ASCII_WIDTH.min, width))
    : ASCII_WIDTH.default;
}

// Match the editor's maxLength without leaving half of a surrogate pair.
function limitText(value, maxLength) {
  return String(value ?? '').slice(0, maxLength).replace(/[\uD800-\uDBFF]$/, '');
}

export function limitFields(fields) {
  return fields.slice(0, FIELD_LIMITS.count).map((field) => ({
    key: limitText(field?.key, FIELD_LIMITS.key),
    value: limitText(field?.value, FIELD_LIMITS.value)
  }));
}

export function limitAsciiLines(lines) {
  return lines.slice(0, ASCII_LIMITS.lines).map((line) =>
    limitText(line, ASCII_LIMITS.columns)
  );
}
