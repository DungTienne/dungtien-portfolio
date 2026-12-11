import { describe, expect, it } from 'vitest';
import { getProductActionKey, isExternalUrl, isPlaceholderUrl } from './links';

describe('isExternalUrl', () => {
  it('accepts http and https URLs', () => {
    expect(isExternalUrl('https://www.tiktok.com/@x')).toBe(true);
    expect(isExternalUrl('http://example.com')).toBe(true);
  });

  it('rejects placeholders, anchors, mailto and relative paths', () => {
    expect(isExternalUrl('#')).toBe(false);
    expect(isExternalUrl('mailto:a@b.c')).toBe(false);
    expect(isExternalUrl('/cv/cv.pdf')).toBe(false);
  });
});

describe('isPlaceholderUrl', () => {
  it('is true only for "#" and empty values', () => {
    expect(isPlaceholderUrl('#')).toBe(true);
    expect(isPlaceholderUrl(' # ')).toBe(true);
    expect(isPlaceholderUrl('')).toBe(true);
    expect(isPlaceholderUrl('#top')).toBe(false);
    expect(isPlaceholderUrl('https://example.com')).toBe(false);
  });
});

describe('getProductActionKey', () => {
  it('prefers download over demo over source', () => {
    expect(getProductActionKey([{ type: 'github' }, { type: 'download' }])).toBe(
      'products.action.download',
    );
    expect(getProductActionKey([{ type: 'github' }, { type: 'demo' }])).toBe(
      'products.action.demo',
    );
    expect(getProductActionKey([{ type: 'github' }])).toBe('products.action.source');
  });

  it('returns undefined without links', () => {
    expect(getProductActionKey([])).toBeUndefined();
  });
});
