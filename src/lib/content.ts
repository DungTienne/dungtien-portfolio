import { getCollection, getEntry, type CollectionEntry } from 'astro:content';
import type { Lang } from '../i18n/utils';
import { isPlaceholderUrl } from './links';
import {
  assertProjectPairs,
  langFromId,
  pickL10n,
  projectSlugFromId,
  sortByOrder,
  type L10n,
} from './contentUtils';

// Pages and components read content only through these helpers, never via getCollection directly.
export { pickL10n };
export type { L10n };

export type Project = CollectionEntry<'projects'> & { slug: string; lang: Lang };
export type Profile = CollectionEntry<'profile'>['data'];
export type ExperienceCommit = CollectionEntry<'experience'>['data'] & { hash: string };
export type SkillGroup = CollectionEntry<'skills'>['data'] & { id: string };
export type DebuggerStep = CollectionEntry<'debuggerSteps'>['data'] & { id: string };
export type Service = CollectionEntry<'services'>['data'] & { id: string };
export type ServiceScale = CollectionEntry<'serviceScales'>['data'] & { id: string };
export type Video = CollectionEntry<'videos'>['data'] & { id: string };
export type Social = CollectionEntry<'socials'>['data'] & { id: string };

/** Every project entry, sorted by `order`, after checking each slug has matching vi + en files. */
async function getAllProjects(): Promise<Project[]> {
  const entries = await getCollection('projects');
  assertProjectPairs(entries);
  return sortByOrder(entries).map((entry) => {
    const slug = projectSlugFromId(entry.id);
    const lang = langFromId(entry.id);
    // Unreachable after assertProjectPairs; kept so the types narrow without casts.
    if (!slug || !lang) throw new Error(`Invalid project id "${entry.id}"`);
    return { ...entry, slug, lang };
  });
}

export async function getProjects(lang: Lang): Promise<Project[]> {
  return (await getAllProjects()).filter((project) => project.lang === lang);
}

export async function getFeaturedProjects(lang: Lang): Promise<Project[]> {
  return (await getProjects(lang)).filter((project) => project.data.featured);
}

export async function getProject(slug: string, lang: Lang): Promise<Project | undefined> {
  return (await getProjects(lang)).find((project) => project.slug === slug);
}

/** Slugs in display order, for `getStaticPaths`. */
export async function getProjectSlugs(): Promise<string[]> {
  return (await getProjects('vi')).map((project) => project.slug);
}

export async function getProfile(): Promise<Profile> {
  const entry = await getEntry('profile', 'main');
  if (!entry) throw new Error('src/content/data/profile.json must contain an entry with id "main"');
  return entry.data;
}

/** Newest commit first, as in `git log` (the order of experience.json). */
export async function getExperience(): Promise<ExperienceCommit[]> {
  const entries = await getCollection('experience');
  return sortByOrder(entries).map((entry) => ({ ...entry.data, hash: entry.id }));
}

export async function getSkills(): Promise<SkillGroup[]> {
  const entries = await getCollection('skills');
  return sortByOrder(entries).map((entry) => ({ ...entry.data, id: entry.id }));
}

export async function getDebuggerSteps(): Promise<DebuggerStep[]> {
  const entries = await getCollection('debuggerSteps');
  return sortByOrder(entries).map((entry) => ({ ...entry.data, id: entry.id }));
}

export async function getServices(): Promise<Service[]> {
  const entries = await getCollection('services');
  return sortByOrder(entries).map((entry) => ({ ...entry.data, id: entry.id }));
}

export async function getServiceScales(): Promise<ServiceScale[]> {
  const entries = await getCollection('serviceScales');
  return sortByOrder(entries).map((entry) => ({ ...entry.data, id: entry.id }));
}

/** Videos still waiting for a real link ("#") are left out, so sample data never reaches the site. */
export async function getVideos(): Promise<Video[]> {
  const entries = await getCollection('videos', ({ data }) => !isPlaceholderUrl(data.url));
  return sortByOrder(entries).map((entry) => ({ ...entry.data, id: entry.id }));
}

/** Like videos, networks without a real link yet are left out. */
export async function getSocials(): Promise<Social[]> {
  const entries = await getCollection('socials', ({ data }) => !isPlaceholderUrl(data.url));
  return sortByOrder(entries).map((entry) => ({ ...entry.data, id: entry.id }));
}
