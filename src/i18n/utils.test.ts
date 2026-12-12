import { describe, expect, it } from 'vitest';
import { ui, type UiKey } from './ui';
import { getAlternatePath, getLangFromUrl, localizePath, useTranslations } from './utils';

const url = (path: string) => new URL(path, 'https://example.com');

describe('getLangFromUrl', () => {
  it('returns vi for the root and unprefixed paths', () => {
    expect(getLangFromUrl(url('/'))).toBe('vi');
    expect(getLangFromUrl(url('/projects/x'))).toBe('vi');
  });

  it('returns en for /en and prefixed paths', () => {
    expect(getLangFromUrl(url('/en'))).toBe('en');
    expect(getLangFromUrl(url('/en/'))).toBe('en');
    expect(getLangFromUrl(url('/en/projects/x'))).toBe('en');
  });

  it('does not treat a segment that merely starts with "en" as English', () => {
    expect(getLangFromUrl(url('/english'))).toBe('vi');
  });
});

describe('localizePath', () => {
  it('leaves vi paths unprefixed', () => {
    expect(localizePath('/', 'vi')).toBe('/');
    expect(localizePath('/projects/x', 'vi')).toBe('/projects/x');
  });

  it('prefixes en paths with /en', () => {
    expect(localizePath('/', 'en')).toBe('/en/');
    expect(localizePath('/projects/x', 'en')).toBe('/en/projects/x');
  });

  it('keeps the #hash and ?query', () => {
    expect(localizePath('/#gioi-thieu', 'vi')).toBe('/#gioi-thieu');
    expect(localizePath('/#gioi-thieu', 'en')).toBe('/en/#gioi-thieu');
    expect(localizePath('/projects/x?ref=a#top', 'en')).toBe('/en/projects/x?ref=a#top');
  });

  it('does not double-prefix an already localized path', () => {
    expect(localizePath('/en/projects/x', 'en')).toBe('/en/projects/x');
    expect(localizePath('/en/#lien-he', 'vi')).toBe('/#lien-he');
  });

  it('adds the missing leading slash', () => {
    expect(localizePath('projects/x', 'en')).toBe('/en/projects/x');
  });
});

describe('getAlternatePath', () => {
  it('maps a vi path to en and back', () => {
    expect(getAlternatePath('/', 'en')).toBe('/en/');
    expect(getAlternatePath('/projects/x', 'en')).toBe('/en/projects/x');
    expect(getAlternatePath('/en/', 'vi')).toBe('/');
    expect(getAlternatePath('/en', 'vi')).toBe('/');
    expect(getAlternatePath('/en/projects/x', 'vi')).toBe('/projects/x');
  });

  it('is a no-op when the target is the current language', () => {
    expect(getAlternatePath('/en/projects/x', 'en')).toBe('/en/projects/x');
    expect(getAlternatePath('/projects/x', 'vi')).toBe('/projects/x');
  });
});

describe('useTranslations', () => {
  it('returns the string for the requested language', () => {
    expect(useTranslations('vi')('nav.about')).toBe(ui.vi['nav.about']);
    expect(useTranslations('en')('nav.about')).toBe(ui.en['nav.about']);
  });

  it('fills {placeholders} and leaves unknown ones untouched', () => {
    const t = useTranslations('en');
    expect(t('footer.copyright', { year: 2026, name: 'A', host: 'h.dev' })).toBe(
      '© 2026 A · h.dev',
    );
    expect(t('footer.copyright', { year: 2026 })).toBe('© 2026 {name} · {host}');
  });
});

describe('ui dictionaries', () => {
  it('have the same non-empty keys in vi and en', () => {
    const viKeys = Object.keys(ui.vi).sort();
    expect(Object.keys(ui.en).sort()).toEqual(viKeys);
    for (const key of viKeys as UiKey[]) {
      expect(ui.vi[key]).not.toBe('');
      expect(ui.en[key]).not.toBe('');
    }
  });

  it('reports a missing key as a TypeScript error (checked by `astro check`)', () => {
    // @ts-expect-error 'nav.about' is missing, so this must not type-check
    const incomplete: Record<UiKey, string> = { 'site.description': 'x' };
    expect(Object.keys(incomplete)).toHaveLength(1);
  });
});
