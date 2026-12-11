/** One probe of the binary search: the window `[lo, hi]`, the middle index and the comparison. */
export interface SearchStep {
  lo: number;
  hi: number;
  mid: number;
  /** Query compared with `items[mid]`: -1 is smaller (go left), 0 equal, 1 larger (go right). */
  cmp: -1 | 0 | 1;
}

export interface SearchResult {
  steps: SearchStep[];
  /** Index of the match, or -1 when the loop ends with `lo > hi`. */
  index: number;
}

/** Plain code-unit comparison, the same ordering as `Array.prototype.sort()` on strings. */
export function compareStrings(a: string, b: string): -1 | 0 | 1 {
  if (a < b) return -1;
  if (a > b) return 1;
  return 0;
}

/**
 * Binary search over a sorted list that records every probe, so the 404 page can replay it.
 * `items` must already be sorted with `compareStrings` (use `sortRoutes`).
 */
export function binarySearchSteps(items: readonly string[], query: string): SearchResult {
  const steps: SearchStep[] = [];
  let lo = 0;
  let hi = items.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const cmp = compareStrings(query, items[mid] ?? '');
    steps.push({ lo, hi, mid, cmp });
    if (cmp === 0) return { steps, index: mid };
    if (cmp < 0) hi = mid - 1;
    else lo = mid + 1;
  }
  return { steps, index: -1 };
}

/** Returns a new array ordered for `binarySearchSteps`; the input is not mutated. */
export function sortRoutes(routes: readonly string[]): string[] {
  return [...routes].sort(compareStrings);
}

/**
 * The searched path as the visitor typed it: URL-decoded, no query/hash, no trailing slash
 * (except the root), always starting with "/".
 */
export function normalizeQuery(pathname: string): string {
  let decoded = pathname;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    // Malformed escape such as "%E0%A4%A": search the raw text instead.
  }
  const path = decoded.split(/[?#]/, 1)[0] ?? '';
  const withSlash = path.startsWith('/') ? path : `/${path}`;
  const trimmed = withSlash.replace(/\/+$/, '');
  return trimmed === '' ? '/' : trimmed;
}
