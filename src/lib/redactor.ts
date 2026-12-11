export interface RedactSegment {
  text: string;
  /** True for the sensitive part that the demo scan line blacks out. */
  pii: boolean;
}

/**
 * Splits a sample line into plain and sensitive parts. Sensitive parts are wrapped in `[[ ]]`
 * in the UI dictionary, so translators decide what counts as personal data in each language.
 * An unmatched `[[` stays as plain text.
 */
export function parseRedactions(line: string): RedactSegment[] {
  const segments: RedactSegment[] = [];
  const pattern = /\[\[(.+?)\]\]/g;
  let cursor = 0;
  for (const match of line.matchAll(pattern)) {
    const start = match.index;
    if (start > cursor) segments.push({ text: line.slice(cursor, start), pii: false });
    segments.push({ text: match[1] ?? '', pii: true });
    cursor = start + match[0].length;
  }
  if (cursor < line.length) segments.push({ text: line.slice(cursor), pii: false });
  return segments;
}

/** Number of sensitive parts across all lines (the "redacted N places" counter). */
export function countRedactions(lines: readonly string[]): number {
  return lines.reduce(
    (total, line) => total + parseRedactions(line).filter((segment) => segment.pii).length,
    0,
  );
}
