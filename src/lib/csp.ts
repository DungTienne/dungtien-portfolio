import { createHash } from 'node:crypto';

/** Matches `<script ...>body</script>` without a `src`; JSON data blocks (JSON-LD, console data) are not executable. */
const INLINE_SCRIPT = /<script(?<attrs>(?:\s[^>]*)?)>(?<body>[\s\S]*?)<\/script>/g;

/** CSP source expression (`'sha256-...'`) for one inline script body. */
export function hashScript(body: string): string {
  return `'sha256-${createHash('sha256').update(body, 'utf8').digest('base64')}'`;
}

/** Unique, sorted hashes of every executable inline script in `html`. */
export function collectInlineScriptHashes(html: string): string[] {
  const hashes = new Set<string>();
  for (const { groups } of html.matchAll(INLINE_SCRIPT)) {
    const attrs = groups?.attrs ?? '';
    const body = groups?.body ?? '';
    if (/\ssrc\s*=/i.test(attrs) || /\stype\s*=\s*["']?application\/(?:ld\+)?json/i.test(attrs))
      continue;
    if (body.trim() === '') continue;
    hashes.add(hashScript(body));
  }
  return [...hashes].sort();
}

export const SCRIPT_HASHES_PLACEHOLDER = '__SCRIPT_HASHES__';

/** Fills the placeholder in a `_headers` file; throws if it is missing so a typo cannot ship. */
export function applyScriptHashes(headers: string, hashes: readonly string[]): string {
  if (!headers.includes(SCRIPT_HASHES_PLACEHOLDER)) {
    throw new Error(`_headers has no ${SCRIPT_HASHES_PLACEHOLDER} placeholder`);
  }
  return headers.replaceAll(SCRIPT_HASHES_PLACEHOLDER, hashes.join(' '));
}
