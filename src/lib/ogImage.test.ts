import { describe, expect, it } from 'vitest';
import {
  buildOgTree,
  OG_HEIGHT,
  OG_WIDTH,
  ogImageAlt,
  ogImagePath,
  ogMonogram,
  ogTitleSize,
  type OgCard,
  type OgNode,
} from './ogImage';

const card: OgCard = {
  variant: 'project',
  eyebrow: 'Product',
  title: 'DocRedactor',
  subtitle: 'Remove sensitive data',
  chips: ['v1.0.2', '48 MB'],
  color: '#2F5D8A',
  host: 'example.com',
};

/** Every string leaf of the tree, in document order. */
function texts(node: OgNode | string): string[] {
  if (typeof node === 'string') return [node];
  const children = node.props.children;
  if (children === undefined) return [];
  return (Array.isArray(children) ? children : [children]).flatMap(texts);
}

describe('ogImagePath', () => {
  it('names the home image per language', () => {
    expect(ogImagePath('vi')).toBe('/og/home-vi.png');
    expect(ogImagePath('en')).toBe('/og/home-en.png');
  });

  it('names a product image by slug and language', () => {
    expect(ogImagePath('vi', 'doc-redactor')).toBe('/og/projects/doc-redactor-vi.png');
    expect(ogImagePath('en', 'dubflow')).toBe('/og/projects/dubflow-en.png');
  });
});

describe('ogImageAlt', () => {
  it('joins title and subtitle', () => {
    expect(ogImageAlt({ title: 'A', subtitle: 'B' })).toBe('A – B');
  });

  it('falls back to the title alone', () => {
    expect(ogImageAlt({ title: 'A', subtitle: '' })).toBe('A');
  });
});

describe('ogTitleSize', () => {
  it('shrinks as the title gets longer', () => {
    expect(ogTitleSize('DubFlow')).toBeGreaterThan(ogTitleSize('A long product'));
    expect(ogTitleSize('A long product')).toBeGreaterThan(ogTitleSize('x'.repeat(40)));
  });

  it('counts code points, not UTF-16 units', () => {
    expect(ogTitleSize('😀'.repeat(12))).toBe(96);
  });
});

describe('ogMonogram', () => {
  it('upper-cases the first letter, diacritics included', () => {
    expect(ogMonogram('bức Tường')).toBe('B');
    expect(ogMonogram('  ơn')).toBe('Ơ');
  });

  it('is empty for an empty title', () => {
    expect(ogMonogram('  ')).toBe('');
  });
});

describe('buildOgTree', () => {
  it('is a card of the share-image size', () => {
    const tree = buildOgTree(card);
    expect(tree.props.style).toMatchObject({ width: OG_WIDTH, height: OG_HEIGHT });
  });

  it('contains every text of the card', () => {
    expect(texts(buildOgTree(card))).toEqual(
      expect.arrayContaining([
        'Product',
        'DocRedactor',
        'Remove sensitive data',
        'v1.0.2',
        'example.com',
        'D',
      ]),
    );
  });

  it('omits the chip row when there are no chips', () => {
    const withChips = JSON.stringify(buildOgTree(card));
    const without = JSON.stringify(buildOgTree({ ...card, chips: [] }));
    expect(without.length).toBeLessThan(withChips.length);
    expect(without).not.toContain('v1.0.2');
  });

  it('uses a stack of blocks instead of a monogram on the home variant', () => {
    expect(texts(buildOgTree({ ...card, variant: 'home' }))).not.toContain('D');
  });
});
