import { describe, expect, it } from 'vitest';
import { formatCount, formatFollowers, formatReleaseDate, formatViews } from './format';

describe('formatFollowers', () => {
  it('floors to the nearest thousand and appends "+"', () => {
    expect(formatFollowers(1000, 'vi')).toBe('1.000+');
    expect(formatFollowers(1000, 'en')).toBe('1,000+');
    expect(formatFollowers(1999, 'en')).toBe('1,000+');
    expect(formatFollowers(12_345, 'vi')).toBe('12.000+');
  });

  it('prints small counts exactly, without "+"', () => {
    expect(formatFollowers(0, 'vi')).toBe('0');
    expect(formatFollowers(999, 'en')).toBe('999');
  });

  it('clamps negative and fractional input', () => {
    expect(formatFollowers(-5, 'en')).toBe('0');
    expect(formatFollowers(1500.9, 'en')).toBe('1,000+');
  });
});

describe('formatViews', () => {
  it('uses the locale decimal separator with a "k" suffix', () => {
    expect(formatViews(12_400, 'vi')).toBe('12,4k');
    expect(formatViews(12_400, 'en')).toBe('12.4k');
    expect(formatViews(5_700, 'en')).toBe('5.7k');
  });

  it('drops a trailing .0', () => {
    expect(formatViews(8_000, 'vi')).toBe('8k');
  });

  it('truncates instead of rounding up', () => {
    expect(formatViews(1_990, 'en')).toBe('1.9k');
    expect(formatViews(999_990, 'en')).toBe('999.9k');
  });

  it('prints counts under a thousand as they are', () => {
    expect(formatViews(0, 'vi')).toBe('0');
    expect(formatViews(950, 'en')).toBe('950');
  });

  it('switches to "M" from a million', () => {
    expect(formatViews(1_000_000, 'en')).toBe('1M');
    expect(formatViews(1_250_000, 'vi')).toBe('1,2M');
  });
});

describe('formatCount', () => {
  it('groups digits per language and clamps negatives to zero', () => {
    expect(formatCount(1234, 'vi')).toBe('1.234');
    expect(formatCount(1234, 'en')).toBe('1,234');
    expect(formatCount(41.9, 'en')).toBe('41');
    expect(formatCount(-3, 'en')).toBe('0');
  });
});

describe('formatReleaseDate', () => {
  const date = new Date('2026-12-02');

  it('uses day/month/year in Vietnamese and a short month in English', () => {
    expect(formatReleaseDate(date, 'vi')).toBe('02/12/2026');
    expect(formatReleaseDate(date, 'en')).toBe('Dec 2, 2026');
  });

  it('does not shift the day with the local time zone', () => {
    expect(formatReleaseDate(new Date('2026-01-01'), 'vi')).toBe('01/01/2026');
  });
});
