import type { APIRoute, GetStaticPaths } from 'astro';
import { LANGS, useTranslations, type Lang } from '../../i18n/utils';
import { getProfile, getProject, getProjectSlugs } from '../../lib/content';
import { ogImagePath, type OgCard } from '../../lib/ogImage';
import { renderOgPng } from '../../lib/ogRender';
import { getSiteUrl } from '../../lib/site';

// Rendered at build time (Node prerender, see astro.config.mjs): sharp and font files are not
// available in workerd.
export const prerender = true;

interface Props {
  lang: Lang;
  /** Product slug; absent for the home page. */
  project?: string;
}

/** Route param that `ogImagePath` produces, without the `/og/` prefix and `.png` suffix. */
function slugParam(lang: Lang, project?: string): string {
  return ogImagePath(lang, project)
    .replace(/^\/og\//, '')
    .replace(/\.png$/, '');
}

export const getStaticPaths = (async () => {
  const slugs = await getProjectSlugs();
  return LANGS.flatMap((lang) => [
    { params: { slug: slugParam(lang) }, props: { lang } },
    ...slugs.map((project) => ({
      params: { slug: slugParam(lang, project) },
      props: { lang, project },
    })),
  ]);
}) satisfies GetStaticPaths;

async function buildCard({ lang, project: slug }: Props): Promise<OgCard> {
  const t = useTranslations(lang);
  const host = new URL(getSiteUrl()).host;

  if (!slug) {
    const profile = await getProfile();
    return {
      variant: 'home',
      eyebrow: profile.role[lang],
      title: profile.name,
      subtitle: t('site.description'),
      chips: [],
      color: '',
      host,
    };
  }

  const project = await getProject(slug, lang);
  if (!project) throw new Error(`Project "${slug}" has no ${lang} entry`);
  const { title, summary, color, category, version, size } = project.data;
  return {
    variant: 'project',
    eyebrow: t(`project.eyebrow.${category}`),
    title,
    subtitle: summary,
    chips: [version, size].filter((fact): fact is string => Boolean(fact)),
    color,
    host,
  };
}

export const GET: APIRoute<Props> = async ({ props }) => {
  const png = await renderOgPng(await buildCard(props));
  return new Response(new Uint8Array(png), { headers: { 'Content-Type': 'image/png' } });
};
