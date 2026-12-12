import { localizePath, type Lang, type UiKey } from '../i18n/utils';
import { pickL10n, type L10n } from './contentUtils';
import { formatFollowers } from './format';

/** Fired on `window` when the DevTools console egg solves a challenge; the room throws a party. */
export const ROOM_PARTY_EVENT = 'roomparty';

/** What the card shows for one object in the room. */
export interface RoomCard {
  kicker: string;
  title: string;
  body: string;
  /** Link target of the "read more" button (a section on the home page). */
  href: string;
  /** Hover tooltip text (pointer devices only). */
  tip: string;
}

export interface RoomProduct {
  name: string;
  /** Short line printed on the box. */
  subtitle: string;
  /** Hex colour of the box (the product's own colour). */
  color: string;
  version: string | null;
  card: RoomCard;
}

/** Everything the 3D room needs that is language dependent; serialised into `data-room`. */
export interface RoomData {
  monitor: RoomCard;
  phone: { card: RoomCard; handle: string; followers: string; feed: string[] };
  products: RoomProduct[];
  board: { card: RoomCard; heading: string; services: string[] };
  plane: RoomCard;
}

type Translate = (key: UiKey, params?: Record<string, string | number>) => string;

/** The fields of the content entries that the room reads (kept structural so tests need no Astro). */
export interface RoomDataInput {
  lang: Lang;
  t: Translate;
  profile: { role: L10n; company: string; followers: number; tiktokHandle: string };
  projects: { title: string; hook: string; summary: string; color: string; version?: string }[];
  services: { name: L10n }[];
  videos: { title: L10n }[];
}

/** The board has room for this many lines; more would run off the texture. */
const MAX_BOARD_SERVICES = 5;

export function buildRoomData(input: RoomDataInput): RoomData {
  const { lang, t, profile, projects, services, videos } = input;
  const link = (hash: string) => localizePath(`/#${hash}`, lang);
  const followers = formatFollowers(profile.followers, lang);
  const serviceNames = services.map((service) => pickL10n(service.name, lang));

  return {
    monitor: {
      kicker: t('experience.eyebrow'),
      title: t('room.monitor.title', {
        role: pickL10n(profile.role, lang),
        company: profile.company,
      }),
      body: t('room.monitor.body'),
      href: link('kinh-nghiem'),
      tip: t('room.tip.monitor'),
    },
    phone: {
      card: {
        kicker: t('tiktok.eyebrow'),
        title: t('tiktok.title'),
        body: t('room.phone.body', { followers }),
        href: link('tiktok'),
        tip: t('room.tip.phone'),
      },
      handle: profile.tiktokHandle,
      followers: `${followers} ${t('tiktok.followers')}`,
      feed: videos.map((video) => pickL10n(video.title, lang)),
    },
    products: projects.map((project) => ({
      name: project.title,
      subtitle: project.summary,
      color: project.color,
      version: project.version ?? null,
      card: {
        kicker: t('products.eyebrow'),
        title: project.title,
        body: project.hook,
        href: link('san-pham'),
        tip: t('room.tip.product', { name: project.title }),
      },
    })),
    board: {
      card: {
        kicker: t('services.eyebrow'),
        title: t('pipeline.step1'),
        body: t('room.board.body', { services: serviceNames.join(', ') }),
        href: link('dich-vu'),
        tip: t('room.tip.board'),
      },
      heading: t('room.board.heading'),
      services: serviceNames.slice(0, MAX_BOARD_SERVICES),
    },
    plane: {
      kicker: t('contact.eyebrow'),
      title: t('contact.title'),
      body: t('room.plane.body'),
      href: link('lien-he'),
      tip: t('room.tip.plane'),
    },
  };
}

/** Every string printed onto a texture; used to load the font subsets (Vietnamese) before drawing. */
export function collectTextureText(data: RoomData): string {
  return [
    data.phone.handle,
    data.phone.followers,
    ...data.phone.feed,
    data.board.heading,
    ...data.board.services,
    ...data.products.flatMap((product) => [product.name, product.subtitle, product.version ?? '']),
  ].join(' ');
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

function isRoomCard(value: unknown): value is RoomCard {
  return (
    isRecord(value) &&
    ['kicker', 'title', 'body', 'href', 'tip'].every((key) => typeof value[key] === 'string')
  );
}

function isRoomProduct(value: unknown): value is RoomProduct {
  return (
    isRecord(value) &&
    typeof value.name === 'string' &&
    typeof value.subtitle === 'string' &&
    typeof value.color === 'string' &&
    (value.version === null || typeof value.version === 'string') &&
    isRoomCard(value.card)
  );
}

function isRoomData(value: unknown): value is RoomData {
  if (!isRecord(value)) return false;
  const { monitor, phone, products, board, plane } = value;
  return (
    isRoomCard(monitor) &&
    isRoomCard(plane) &&
    isRecord(phone) &&
    isRoomCard(phone.card) &&
    typeof phone.handle === 'string' &&
    typeof phone.followers === 'string' &&
    isStringArray(phone.feed) &&
    Array.isArray(products) &&
    products.every(isRoomProduct) &&
    isRecord(board) &&
    isRoomCard(board.card) &&
    typeof board.heading === 'string' &&
    isStringArray(board.services)
  );
}

/** Reads the `data-room` attribute; null when it is missing or does not have the expected shape. */
export function parseRoomData(raw: string | null | undefined): RoomData | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    return isRoomData(parsed) ? parsed : null;
  } catch {
    return null;
  }
}
