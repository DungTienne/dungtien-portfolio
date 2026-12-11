import { LANGS, type Lang } from '../i18n/utils';

/** A text that exists in every supported language (the JSON `{ vi, en }` shape). */
export type L10n = Record<Lang, string>;

export function pickL10n(value: L10n, lang: Lang): string {
  return value[lang];
}

function isLang(value: string): value is Lang {
  return LANGS.some((lang) => lang === value);
}

/** Returns a new array sorted by ascending `order`; the input is not mutated. */
export function sortByOrder<T extends { data: { order: number } }>(items: readonly T[]): T[] {
  return [...items].sort((a, b) => a.data.order - b.data.order);
}

/** `doc-redactor/vi` -> `doc-redactor`. Null when the entry is not inside a `<slug>/` folder. */
export function projectSlugFromId(id: string): string | null {
  const cut = id.lastIndexOf('/');
  return cut > 0 ? id.slice(0, cut) : null;
}

/** `doc-redactor/vi` -> `vi`. Null when the file name is not a supported language. */
export function langFromId(id: string): Lang | null {
  const name = id.slice(id.lastIndexOf('/') + 1);
  return isLang(name) ? name : null;
}

/** The fields of a project entry that `assertProjectPairs` reads. */
export interface ProjectPairEntry {
  id: string;
  data: {
    category: string;
    color: string;
    version?: string;
    size?: string;
    paid: boolean;
    featured: boolean;
    order: number;
    demo?: string;
    tech: readonly string[];
    links: readonly { type: string; url: string }[];
  };
}

// Language-independent fields: duplicated in vi.md and en.md, so they must match.
// Link labels are translated text and deliberately not compared.
const SHARED_FIELDS: Record<string, (data: ProjectPairEntry['data']) => unknown> = {
  category: (d) => d.category,
  color: (d) => d.color,
  version: (d) => d.version,
  size: (d) => d.size,
  paid: (d) => d.paid,
  featured: (d) => d.featured,
  order: (d) => d.order,
  demo: (d) => d.demo,
  tech: (d) => d.tech,
  links: (d) => d.links.map(({ type, url }) => ({ type, url })),
};

function show(value: unknown): string {
  return value === undefined ? '(unset)' : JSON.stringify(value);
}

/**
 * Throws one Error listing every problem found, so a content author sees all of them at once:
 * entries outside `<slug>/{vi,en}.md`, a slug missing one language, or language-independent
 * fields that differ between the two files.
 */
export function assertProjectPairs(entries: readonly ProjectPairEntry[]): void {
  const problems: string[] = [];
  const bySlug = new Map<string, Partial<Record<Lang, ProjectPairEntry>>>();

  for (const entry of entries) {
    const slug = projectSlugFromId(entry.id);
    const lang = langFromId(entry.id);
    if (!slug || slug.includes('/')) {
      problems.push(`"${entry.id}": must be at src/content/projects/<slug>/<lang>.md`);
      continue;
    }
    if (!lang) {
      problems.push(
        `"${entry.id}": file name must be one of ${LANGS.map((l) => `${l}.md`).join(', ')}`,
      );
      continue;
    }
    bySlug.set(slug, { ...bySlug.get(slug), [lang]: entry });
  }

  for (const [slug, pair] of bySlug) {
    const missing = LANGS.filter((lang) => !pair[lang]);
    for (const lang of missing) {
      problems.push(`"${slug}": missing ${lang}.md`);
    }
    const [first, ...rest] = LANGS.flatMap((lang) => pair[lang] ?? []);
    if (!first) continue;
    for (const other of rest) {
      for (const [field, read] of Object.entries(SHARED_FIELDS)) {
        const a = JSON.stringify(read(first.data));
        const b = JSON.stringify(read(other.data));
        if (a !== b) {
          problems.push(
            `"${slug}": "${field}" differs between ${langFromId(first.id)}.md (${show(read(first.data))}) and ${langFromId(other.id)}.md (${show(read(other.data))})`,
          );
        }
      }
    }
  }

  if (problems.length > 0) {
    throw new Error(`Invalid project content:\n${problems.map((p) => `  - ${p}`).join('\n')}`);
  }
}
