import { describe, expect, it } from 'vitest';
import { DEFAULT_SITE_URL, getSiteUrl } from './site';

describe('getSiteUrl', () => {
  it('falls back to the default URL when the value is undefined', () => {
    expect(getSiteUrl(undefined)).toBe(DEFAULT_SITE_URL);
  });

  it('falls back to the default URL when the value is empty', () => {
    expect(getSiteUrl('')).toBe(DEFAULT_SITE_URL);
  });

  it('returns a custom value', () => {
    expect(getSiteUrl('https://example.com')).toBe('https://example.com');
  });

  it('strips trailing slashes', () => {
    expect(getSiteUrl('https://example.com/')).toBe('https://example.com');
    expect(getSiteUrl(`${DEFAULT_SITE_URL}//`)).toBe(DEFAULT_SITE_URL);
  });
});
