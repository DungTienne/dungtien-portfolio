/** Reads a CSS custom property from `<html>`; `fallback` when it is not defined. */
export function cssValue(name: string, fallback: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
}

export interface FontStacks {
  display: string;
  body: string;
  mono: string;
  hand: string;
}

/**
 * The Fonts API registers self-hosted faces under generated family names, so canvas text must
 * use the same stacks as the page (the `--font-*` variables) rather than plain family names.
 */
export function fontStacks(): FontStacks {
  return {
    display: cssValue('--font-bricolage', '"Bricolage Grotesque", sans-serif'),
    body: cssValue('--font-be-vietnam', '"Be Vietnam Pro", sans-serif'),
    mono: cssValue('--font-jetbrains', '"JetBrains Mono", monospace'),
    hand: cssValue('--font-shantell', '"Shantell Sans", cursive'),
  };
}
