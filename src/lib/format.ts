import type { Lang } from '../i18n/utils';

const LOCALES: Record<Lang, string> = { vi: 'vi-VN', en: 'en-US' };

function numberFormat(lang: Lang, options?: Intl.NumberFormatOptions): Intl.NumberFormat {
  return new Intl.NumberFormat(LOCALES[lang], options);
}

/**
 * Follower count as a floor ("1.000+" vi, "1,000+" en): from 1000 up it is rounded down to the
 * nearest thousand and gets a "+", so the page never claims more than the real count.
 */
export function formatFollowers(count: number, lang: Lang): string {
  const safe = Math.max(0, Math.trunc(count));
  if (safe < 1000) return numberFormat(lang).format(safe);
  return `${numberFormat(lang).format(Math.floor(safe / 1000) * 1000)}+`;
}

/**
 * Compact view count: "12,4k" (vi) / "12.4k" (en), "1,2M" above a million.
 * Not `Intl` `notation: 'compact'`: its Vietnamese short form is "12 N", not the "k" viewers expect.
 * Values are truncated to one decimal, never rounded up.
 */
export function formatViews(count: number, lang: Lang): string {
  const safe = Math.max(0, Math.trunc(count));
  const oneDecimal = numberFormat(lang, { maximumFractionDigits: 1 });
  if (safe < 1000) return oneDecimal.format(safe);
  if (safe < 1_000_000) {
    const thousands = Math.floor(safe / 100) / 10;
    // 999.950 would otherwise print "1000k".
    if (thousands < 1000) return `${oneDecimal.format(thousands)}k`;
  }
  return `${oneDecimal.format(Math.floor(safe / 100_000) / 10)}M`;
}

/** Plain count with the language's grouping ("1.234" vi, "1,234" en). */
export function formatCount(count: number, lang: Lang): string {
  return numberFormat(lang).format(Math.max(0, Math.trunc(count)));
}

/**
 * Release date as written in the changelog: "02/12/2026" (vi) / "Dec 2, 2026" (en).
 * Dates in content are UTC midnight (`2026-12-02`), so format in UTC to avoid a day shift.
 */
export function formatReleaseDate(date: Date, lang: Lang): string {
  const options: Intl.DateTimeFormatOptions =
    lang === 'vi'
      ? { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC' }
      : { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' };
  return new Intl.DateTimeFormat(LOCALES[lang], options).format(date);
}
