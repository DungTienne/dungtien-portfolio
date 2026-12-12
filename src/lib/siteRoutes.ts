import { localizePath, type Lang, type UiKey } from '../i18n/utils';
import { sortRoutes } from './binarySearch';

/** Home-page sections, in page order. Ids stay Vietnamese in both languages (stable anchors). */
export const HOME_SECTIONS = [
  { id: 'gioi-thieu', key: 'nav.about' },
  { id: 'kinh-nghiem', key: 'nav.experience' },
  { id: 'san-pham', key: 'nav.products' },
  { id: 'dich-vu', key: 'nav.services' },
  { id: 'tiktok', key: 'nav.tiktok' },
  { id: 'lien-he', key: 'nav.contact' },
] as const satisfies readonly { id: string; key: UiKey }[];

/** Path of a product detail page, before localization. Ends with `/` like the served URL (no redirect). */
export function projectPath(slug: string): string {
  return `/projects/${slug}/`;
}

/**
 * Every real route of the site in one language (home, its section anchors, product pages),
 * sorted for the 404 binary search. Built from the same sources as the pages, never hard-coded.
 */
export function buildSiteRoutes(lang: Lang, projectSlugs: readonly string[]): string[] {
  const paths = [
    '/',
    ...HOME_SECTIONS.map(({ id }) => `/#${id}`),
    ...projectSlugs.map(projectPath),
  ];
  return sortRoutes(paths.map((path) => localizePath(path, lang)));
}
