/**
 * robots.txt body: everything is crawlable except the API, and the sitemap index is advertised.
 * `siteUrl` has no trailing slash (see `getSiteUrl`).
 */
export function buildRobotsTxt(siteUrl: string): string {
  return [
    'User-agent: *',
    'Allow: /',
    'Disallow: /api/',
    '',
    `Sitemap: ${siteUrl}/sitemap-index.xml`,
    '',
  ].join('\n');
}
