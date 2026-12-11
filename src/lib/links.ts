import type { UiKey } from '../i18n/utils';

/** True for absolute http(s) URLs. "#" placeholders and `mailto:` are not external pages. */
export function isExternalUrl(url: string): boolean {
  return /^https?:\/\//i.test(url);
}

/** True for the "#" (or empty) placeholder the owner has not replaced with a real URL yet. */
export function isPlaceholderUrl(url: string): boolean {
  const trimmed = url.trim();
  return trimmed === '' || trimmed === '#';
}

export type ProductLinkType = 'demo' | 'download' | 'github';

/**
 * What a visitor can do with a product, shown as the tag on its box.
 * A download beats a live demo, which beats source only; no links at all means no tag.
 */
export function getProductActionKey(
  links: readonly { type: ProductLinkType }[],
): Extract<UiKey, `products.action.${string}`> | undefined {
  const types = new Set(links.map((link) => link.type));
  if (types.has('download')) return 'products.action.download';
  if (types.has('demo')) return 'products.action.demo';
  if (types.has('github')) return 'products.action.source';
  return undefined;
}
