import { defineCollection } from 'astro:content';
import { file, glob } from 'astro/loaders';
import { z } from 'astro/zod';

// Every visible string in JSON data is written in both languages; a missing one fails the build.
const l10n = z.object({ vi: z.string().min(1), en: z.string().min(1) });

// URLs may be "#" placeholders until the owner fills in real links (part 12), so no z.url().
const url = z.string().min(1);

const DATA_DIR = 'src/content/data';

/**
 * Each JSON file is an array of objects with a unique `id` (the `file()` loader requirement),
 * so one file = one collection; `profile` is a single entry with id "main".
 * `services.json` holds two lists that become two collections via `key`.
 *
 * getCollection() returns file entries sorted by id, not in file order. The parser therefore
 * stamps each item with `order` = its index, and lib/content.ts sorts by it again.
 */
function jsonList(key?: string) {
  return (text: string): Record<string, unknown>[] => {
    const parsed: unknown = JSON.parse(text);
    const list =
      key && typeof parsed === 'object' && parsed !== null ? Reflect.get(parsed, key) : parsed;
    if (!Array.isArray(list)) {
      throw new Error(
        `${DATA_DIR}: ${key ? `"${key}"` : 'the file'} must be an array of objects with an id`,
      );
    }
    return list.map((item: Record<string, unknown>, index) => ({ ...item, order: index }));
  };
}

const projects = defineCollection({
  // Layout: src/content/projects/<slug>/{vi,en}.md (screenshots live next to the files).
  loader: glob({ pattern: '**/*.md', base: 'src/content/projects' }),
  schema: ({ image }) =>
    z.object({
      title: z.string().min(1),
      hook: z.string().min(1),
      summary: z.string().min(1),
      color: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'color must be a hex value like #2F5D8A'),
      category: z.enum(['desktop', 'web']),
      version: z.string().optional(),
      size: z.string().optional(),
      os: z.string().optional(),
      license: z.string().optional(),
      // Display text such as "Miễn phí"; `paid` is the machine-readable flag.
      price: z.string().optional(),
      paid: z.boolean().default(false),
      featured: z.boolean(),
      order: z.number(),
      tech: z.array(z.string().min(1)).default([]),
      links: z
        .array(
          z.object({
            type: z.enum(['demo', 'download', 'github']),
            url,
            label: z.string().optional(),
          }),
        )
        .default([]),
      features: z
        .array(z.object({ title: z.string().min(1), desc: z.string().min(1) }))
        .default([]),
      specs: z.array(z.object({ label: z.string().min(1), value: z.string().min(1) })).default([]),
      releases: z
        .array(
          z.object({ version: z.string().min(1), date: z.coerce.date(), notes: z.string().min(1) }),
        )
        .default([]),
      screenshots: z
        .array(z.object({ src: image(), alt: z.string().min(1), caption: z.string().min(1) }))
        .default([]),
      // Name of a product-specific demo component; only DocRedactor has one so far.
      demo: z.enum(['doc-redactor']).optional(),
      disclaimer: z.string().optional(),
    }),
});

const profile = defineCollection({
  loader: file(`${DATA_DIR}/profile.json`),
  schema: z.object({
    name: z.string().min(1),
    role: l10n,
    intro: l10n,
    company: z.string().min(1),
    location: l10n,
    cvUrl: l10n,
    // Typed by hand (no TikTok API); shown as "1.000+" in the UI.
    followers: z.number().int().nonnegative(),
    tiktokHandle: z.string().min(1),
    email: z.string().min(1),
  }),
});

const experience = defineCollection({
  // The entry id is the short commit hash.
  loader: file(`${DATA_DIR}/experience.json`, { parser: jsonList() }),
  schema: z.object({
    order: z.number(),
    // Branch lane in the git graph: 0 main, 1 tiktok, 2 side-projects.
    lane: z.union([z.literal(0), z.literal(1), z.literal(2)]),
    // Lane this commit branches from, drawn as a connector.
    from: z.union([z.literal(0), z.literal(1), z.literal(2)]).optional(),
    ref: z.object({ type: z.enum(['head', 'tag']), label: z.string().min(1) }).optional(),
    kind: z.enum(['commit', 'merge', 'root']).default('commit'),
    message: l10n,
    when: l10n,
    diff: z.array(z.object({ sign: z.enum(['+', '-']), text: l10n })).default([]),
  }),
});

const skills = defineCollection({
  loader: file(`${DATA_DIR}/skills.json`, { parser: jsonList() }),
  schema: z.object({
    order: z.number(),
    label: l10n,
    // Plain names, no levels. .NET is one item among equals (requirements, skills rule).
    items: z.array(z.string().min(1)).min(1),
  }),
});

const debuggerSteps = defineCollection({
  // Array order is the step order (and the code line order).
  loader: file(`${DATA_DIR}/debugger.json`, { parser: jsonList() }),
  schema: z
    .object({
      order: z.number(),
      code: z
        .array(
          z.object({
            text: z.string(),
            kind: z.enum(['plain', 'keyword', 'type', 'string']).default('plain'),
          }),
        )
        .min(1),
      breakpoint: z.boolean().default(false),
      vars: z.array(z.object({ name: z.string().min(1), value: z.string().min(1) })).min(1),
      // Reveals the toolbox keycaps on this step.
      showSkills: z.boolean().default(false),
      caption: l10n,
      // Substring of `caption` (per language) rendered as a highlight.
      highlight: l10n.optional(),
    })
    .refine(
      ({ caption, highlight }) =>
        !highlight || (caption.vi.includes(highlight.vi) && caption.en.includes(highlight.en)),
      { message: 'highlight must be a substring of caption in both languages' },
    ),
});

const services = defineCollection({
  loader: file(`${DATA_DIR}/services.json`, { parser: jsonList('services') }),
  schema: z.object({
    order: z.number(),
    icon: z.string().min(1),
    name: l10n,
    desc: l10n,
    stack: z.string().min(1),
    artifacts: l10n,
    example: l10n,
  }),
});

const serviceScales = defineCollection({
  loader: file(`${DATA_DIR}/services.json`, { parser: jsonList('scales') }),
  schema: z.object({
    order: z.number(),
    label: l10n,
    hint: l10n,
    // Reference figures only; no public price list.
    duration: l10n,
    demos: z.number().int().positive(),
    build: l10n,
  }),
});

const videos = defineCollection({
  loader: file(`${DATA_DIR}/videos.json`, { parser: jsonList() }),
  schema: ({ image }) =>
    z.object({
      order: z.number(),
      topic: z.string().min(1),
      title: l10n,
      // Typed by hand (no TikTok API).
      views: z.number().int().nonnegative(),
      url,
      cover: image().optional(),
    }),
});

const socials = defineCollection({
  loader: file(`${DATA_DIR}/socials.json`, { parser: jsonList() }),
  schema: z.object({
    order: z.number(),
    type: z.enum(['tiktok', 'github', 'linkedin', 'facebook', 'zalo', 'email']),
    label: z.string().min(1),
    url,
    handle: z.string().min(1),
  }),
});

export const collections = {
  projects,
  profile,
  experience,
  skills,
  debuggerSteps,
  services,
  serviceScales,
  videos,
  socials,
};
