export const DEFAULT_SITE_URL = 'https://dungtienne.id.vn';

/**
 * Returns the public site URL without a trailing slash.
 * `value` is injectable so the function can be tested without touching import.meta.env.
 */
export function getSiteUrl(value: string | undefined = import.meta.env.PUBLIC_SITE_URL): string {
  const url = value?.trim() || DEFAULT_SITE_URL;
  return url.replace(/\/+$/, '');
}
