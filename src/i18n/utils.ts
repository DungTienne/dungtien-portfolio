import { DEFAULT_LANG, LANGS, ui, type Lang, type UiKey } from './ui';

export { DEFAULT_LANG, LANGS };
export type { Lang, UiKey };

function isLang(value: string | undefined): value is Lang {
  return LANGS.some((lang) => lang === value);
}

/** The first URL segment decides the language; no recognised prefix means the default (vi). */
export function getLangFromUrl(url: URL): Lang {
  const [, first] = url.pathname.split('/');
  return isLang(first) && first !== DEFAULT_LANG ? first : DEFAULT_LANG;
}

/** Returns a translator; `params` fills `{name}` placeholders. */
export function useTranslations(lang: Lang) {
  return function t(key: UiKey, params?: Record<string, string | number>): string {
    const text = ui[lang][key];
    if (!params) return text;
    return text.replace(/\{(\w+)\}/g, (match, name: string) =>
      name in params ? String(params[name]) : match,
    );
  };
}

/** Prefixes a site path with the language segment (vi has none), keeping `?query` and `#hash`. */
export function localizePath(path: string, lang: Lang): string {
  const suffixStart = path.search(/[?#]/);
  const pathname = suffixStart === -1 ? path : path.slice(0, suffixStart);
  const suffix = suffixStart === -1 ? '' : path.slice(suffixStart);
  const base = stripLangPrefix(pathname.startsWith('/') ? pathname : `/${pathname}`);
  if (lang === DEFAULT_LANG) return `${base}${suffix}`;
  return `${base === '/' ? '/en/' : `/en${base}`}${suffix}`;
}

/** Same page in another language, e.g. `/en/projects/x` + `vi` -> `/projects/x`. */
export function getAlternatePath(pathname: string, targetLang: Lang): string {
  return localizePath(pathname, targetLang);
}

function stripLangPrefix(pathname: string): string {
  for (const lang of LANGS) {
    if (lang === DEFAULT_LANG) continue;
    if (pathname === `/${lang}`) return '/';
    if (pathname.startsWith(`/${lang}/`)) return pathname.slice(lang.length + 1);
  }
  return pathname;
}
