import { describe, expect, it } from 'vitest';
import {
  assertProjectPairs,
  langFromId,
  pickL10n,
  projectSlugFromId,
  sortByOrder,
  type ProjectPairEntry,
} from './contentUtils';

function project(id: string, data: Partial<ProjectPairEntry['data']> = {}): ProjectPairEntry {
  return {
    id,
    data: {
      category: 'desktop',
      color: '#2F5D8A',
      version: 'v1.0.0',
      size: '48 MB',
      paid: false,
      featured: true,
      order: 1,
      demo: undefined,
      tech: ['Python'],
      links: [{ type: 'download', url: '#' }],
      ...data,
    },
  };
}

describe('pickL10n', () => {
  it('returns the text for the requested language', () => {
    const value = { vi: 'Xin chào', en: 'Hello' };
    expect(pickL10n(value, 'vi')).toBe('Xin chào');
    expect(pickL10n(value, 'en')).toBe('Hello');
  });
});

describe('sortByOrder', () => {
  it('sorts ascending by data.order', () => {
    const items = [{ data: { order: 3 } }, { data: { order: 1 } }, { data: { order: 2 } }];
    expect(sortByOrder(items).map((i) => i.data.order)).toEqual([1, 2, 3]);
  });

  it('does not mutate the input array', () => {
    const items = [{ data: { order: 2 } }, { data: { order: 1 } }];
    sortByOrder(items);
    expect(items.map((i) => i.data.order)).toEqual([2, 1]);
  });

  it('keeps the original order for equal values', () => {
    const items = [
      { id: 'a', data: { order: 1 } },
      { id: 'b', data: { order: 1 } },
    ];
    expect(sortByOrder(items).map((i) => i.id)).toEqual(['a', 'b']);
  });
});

describe('projectSlugFromId', () => {
  it('returns the folder name', () => {
    expect(projectSlugFromId('doc-redactor/vi')).toBe('doc-redactor');
  });

  it('returns null when there is no folder', () => {
    expect(projectSlugFromId('vi')).toBeNull();
  });

  it('keeps nested folders so they can be reported', () => {
    expect(projectSlugFromId('a/b/vi')).toBe('a/b');
  });
});

describe('langFromId', () => {
  it('reads the language from the file name', () => {
    expect(langFromId('doc-redactor/vi')).toBe('vi');
    expect(langFromId('doc-redactor/en')).toBe('en');
  });

  it('returns null for an unsupported language', () => {
    expect(langFromId('doc-redactor/fr')).toBeNull();
    expect(langFromId('doc-redactor/index')).toBeNull();
  });
});

describe('assertProjectPairs', () => {
  it('accepts matching vi/en pairs', () => {
    const entries = [
      project('a/vi'),
      project('a/en'),
      project('b/vi', { order: 2 }),
      project('b/en', { order: 2 }),
    ];
    expect(() => assertProjectPairs(entries)).not.toThrow();
  });

  it('accepts an empty list', () => {
    expect(() => assertProjectPairs([])).not.toThrow();
  });

  it('ignores differing link labels (translated text)', () => {
    const vi = project('a/vi');
    const en = project('a/en');
    // Real entries carry `label`; going through a variable avoids the excess-property check.
    const viLinks = [{ type: 'download', url: '#', label: 'Tải về' }];
    const enLinks = [{ type: 'download', url: '#', label: 'Download' }];
    vi.data.links = viLinks;
    en.data.links = enLinks;
    expect(() => assertProjectPairs([vi, en])).not.toThrow();
  });

  it('reports a slug missing its en file', () => {
    expect(() => assertProjectPairs([project('a/vi')])).toThrow(
      'Invalid project content:\n  - "a": missing en.md',
    );
  });

  it('reports a slug missing its vi file', () => {
    expect(() => assertProjectPairs([project('a/en')])).toThrow('"a": missing vi.md');
  });

  it('reports a differing color with both values', () => {
    const entries = [project('a/vi'), project('a/en', { color: '#C2401C' })];
    expect(() => assertProjectPairs(entries)).toThrow(
      '"a": "color" differs between vi.md ("#2F5D8A") and en.md ("#C2401C")',
    );
  });

  it('reports differing links by type and url', () => {
    const entries = [
      project('a/vi'),
      project('a/en', { links: [{ type: 'download', url: 'https://example.com' }] }),
    ];
    expect(() => assertProjectPairs(entries)).toThrow('"a": "links" differs');
  });

  it('reports a field set in one file only', () => {
    const entries = [project('a/vi'), project('a/en', { version: undefined })];
    expect(() => assertProjectPairs(entries)).toThrow('"version" differs');
    expect(() => assertProjectPairs(entries)).toThrow('(unset)');
  });

  it.each([
    ['category', { category: 'web' }],
    ['version', { version: 'v2.0.0' }],
    ['paid', { paid: true }],
    ['featured', { featured: false }],
    ['order', { order: 9 }],
    ['demo', { demo: 'doc-redactor' }],
    ['tech', { tech: ['Rust'] }],
  ] as const)('reports a differing %s', (field, override) => {
    const entries = [project('a/vi'), project('a/en', override)];
    expect(() => assertProjectPairs(entries)).toThrow(`"${field}" differs`);
  });

  it('lists every problem in one error', () => {
    const entries = [
      project('a/vi'),
      project('b/vi'),
      project('b/en', { color: '#000000', order: 5 }),
    ];
    let message = '';
    try {
      assertProjectPairs(entries);
    } catch (error) {
      message = error instanceof Error ? error.message : String(error);
    }
    expect(message).toContain('"a": missing en.md');
    expect(message).toContain('"b": "color" differs');
    expect(message).toContain('"b": "order" differs');
  });

  it('reports an unsupported language file', () => {
    expect(() => assertProjectPairs([project('a/fr')])).toThrow(
      '"a/fr": file name must be one of vi.md, en.md',
    );
  });

  it('reports entries outside a slug folder', () => {
    expect(() => assertProjectPairs([project('vi')])).toThrow(
      '"vi": must be at src/content/projects/<slug>/<lang>.md',
    );
    expect(() => assertProjectPairs([project('a/b/vi')])).toThrow('"a/b/vi": must be at');
  });
});
