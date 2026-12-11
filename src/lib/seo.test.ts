import { describe, expect, it } from 'vitest';
import { buildBreadcrumbJsonLd, buildSoftwareApplicationJsonLd, serializeJsonLd } from './seo';

const base = {
  name: 'DocRedactor',
  description: 'Hides personal data',
  url: 'https://example.com/projects/doc-redactor',
  lang: 'vi',
  category: 'desktop' as const,
  paid: false,
};

describe('buildSoftwareApplicationJsonLd', () => {
  it('describes a free desktop app with a zero-price offer', () => {
    const data = buildSoftwareApplicationJsonLd({
      ...base,
      os: 'Windows 10/11',
      version: 'v1.0.2',
      authorName: 'Dung',
      authorUrl: 'https://example.com/',
    });
    expect(data).toMatchObject({
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      name: 'DocRedactor',
      applicationCategory: 'DesktopApplication',
      operatingSystem: 'Windows 10/11',
      softwareVersion: 'v1.0.2',
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'VND' },
      author: { '@type': 'Person', name: 'Dung', url: 'https://example.com/' },
    });
  });

  it('omits the offer for paid apps and optional fields when unset', () => {
    const data = buildSoftwareApplicationJsonLd({ ...base, paid: true, category: 'web' });
    expect(data).not.toHaveProperty('offers');
    expect(data).not.toHaveProperty('softwareVersion');
    expect(data).not.toHaveProperty('author');
    expect(data).toMatchObject({ applicationCategory: 'WebApplication', operatingSystem: 'Any' });
  });
});

describe('buildBreadcrumbJsonLd', () => {
  it('numbers the crumbs from 1 in order', () => {
    const data = buildBreadcrumbJsonLd([
      { name: 'Home', url: 'https://example.com/' },
      { name: 'Products', url: 'https://example.com/#san-pham' },
    ]);
    expect(data).toEqual({
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://example.com/' },
        {
          '@type': 'ListItem',
          position: 2,
          name: 'Products',
          item: 'https://example.com/#san-pham',
        },
      ],
    });
  });
});

describe('serializeJsonLd', () => {
  it('cannot close the script tag and still round-trips through JSON.parse', () => {
    const data = { name: '</script><script>alert(1)</script> & co' };
    const text = serializeJsonLd(data);
    expect(text).not.toContain('<');
    expect(text).not.toContain('>');
    expect(text).toContain('\\u003c/script');
    expect(JSON.parse(text)).toEqual(data);
  });
});
