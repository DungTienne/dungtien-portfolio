import { describe, expect, it } from 'vitest';
import { buildRobotsTxt } from './robots';

describe('buildRobotsTxt', () => {
  const body = buildRobotsTxt('https://example.com');

  it('allows crawling but blocks the API', () => {
    expect(body).toContain('User-agent: *\nAllow: /\nDisallow: /api/');
  });

  it('points to the sitemap index on the given origin', () => {
    expect(body).toContain('Sitemap: https://example.com/sitemap-index.xml');
  });

  it('ends with a single newline', () => {
    expect(body.endsWith('index.xml\n')).toBe(true);
  });
});
