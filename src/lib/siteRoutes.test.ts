import { describe, expect, it } from 'vitest';
import { buildSiteRoutes, projectPath } from './siteRoutes';

describe('buildSiteRoutes', () => {
  it('lists home, every section anchor and every product, sorted', () => {
    const routes = buildSiteRoutes('vi', ['dubflow', 'doc-redactor']);
    expect(routes).toEqual([...routes].sort());
    expect(routes).toContain('/');
    expect(routes).toContain('/#san-pham');
    expect(routes).toContain('/projects/doc-redactor/');
    expect(routes).toContain('/projects/dubflow/');
    expect(routes).toHaveLength(1 + 6 + 2);
  });

  it('prefixes every route with /en in English', () => {
    const routes = buildSiteRoutes('en', ['dubflow']);
    expect(routes.every((route) => route.startsWith('/en/'))).toBe(true);
    expect(routes).toContain('/en/projects/dubflow/');
    expect(routes).toContain('/en/#lien-he');
  });
});

describe('projectPath', () => {
  it('builds the unlocalized detail path', () => {
    expect(projectPath('doc-redactor')).toBe('/projects/doc-redactor/');
  });
});
