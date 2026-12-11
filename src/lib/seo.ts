export type JsonLd = Record<string, unknown>;

/**
 * JSON for an inline `<script type="application/ld+json">`. `<`, `>` and `&` are escaped so
 * content such as "</script>" in a field cannot close the tag; parsers decode them back.
 */
export function serializeJsonLd(data: JsonLd): string {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026');
}

export interface SoftwareApplicationInput {
  name: string;
  description: string;
  /** Absolute URL of the product page. */
  url: string;
  lang: string;
  category: 'desktop' | 'web';
  os?: string;
  version?: string;
  paid: boolean;
  authorName?: string;
  /** Absolute URL of the author's home page; only used together with `authorName`. */
  authorUrl?: string;
}

/**
 * Schema.org SoftwareApplication. A free product gets a zero-price Offer; a paid one gets none,
 * because the content has no machine-readable price to state.
 */
export function buildSoftwareApplicationJsonLd(input: SoftwareApplicationInput): JsonLd {
  const { name, description, url, lang, category, os, version, paid, authorName, authorUrl } =
    input;
  return {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name,
    description,
    url,
    inLanguage: lang,
    applicationCategory: category === 'desktop' ? 'DesktopApplication' : 'WebApplication',
    // Web apps have no OS requirement; "Any" is the schema.org convention for them.
    operatingSystem: os ?? 'Any',
    ...(version ? { softwareVersion: version } : {}),
    ...(paid ? {} : { offers: { '@type': 'Offer', price: '0', priceCurrency: 'VND' } }),
    ...(authorName
      ? {
          author: { '@type': 'Person', name: authorName, ...(authorUrl ? { url: authorUrl } : {}) },
        }
      : {}),
  };
}

export interface Crumb {
  name: string;
  /** Absolute URL. */
  url: string;
}

/** Schema.org BreadcrumbList; positions start at 1 in the given order. */
export function buildBreadcrumbJsonLd(crumbs: readonly Crumb[]): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((crumb, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: crumb.name,
      item: crumb.url,
    })),
  };
}
