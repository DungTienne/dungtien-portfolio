import type { Lang } from '../i18n/utils';

export const OG_WIDTH = 1200;
export const OG_HEIGHT = 630;

/**
 * Satori cannot read CSS variables, so the light palette is repeated here.
 * Source of truth: `@theme` in src/styles/global.css (docs/ui-design.md section 2).
 */
export const OG_COLORS = {
  bg: '#efe7d8',
  surface: '#f8f3ea',
  ink: '#1d1b16',
  muted: '#625b4c',
  accent: '#e2552f',
  accentText: '#b23c17',
  olive: '#5e6838',
  blue: '#2f5d8a',
} as const;

/**
 * Satori only falls back between glyphs reliably across differently named fonts, so each
 * Fontsource subset is registered as its own family and the card asks for the whole stack.
 */
export const OG_SUBSETS = ['latin', 'vietnamese', 'latin-ext'] as const;
export type OgFamily = 'Bricolage Grotesque' | 'Be Vietnam Pro';

/** Name under which one subset of `family` is registered with Satori. */
export function ogFontName(family: OgFamily, subset: (typeof OG_SUBSETS)[number]): string {
  return `${family} ${subset}`;
}

/** `font-family` value covering Latin, Vietnamese and Latin Extended glyphs of `family`. */
export function ogFontStack(family: OgFamily): string {
  return OG_SUBSETS.map((subset) => `'${ogFontName(family, subset)}'`).join(', ');
}

export interface OgCard {
  /** Product pages show one block in the product colour; the home page shows a stack of three. */
  variant: 'home' | 'project';
  eyebrow: string;
  title: string;
  subtitle: string;
  /** Short facts such as version and size. */
  chips: readonly string[];
  /** Product colour; used by the `project` variant only. */
  color: string;
  /** Bare host name, e.g. `dungtienne.id.vn`. */
  host: string;
}

type OgStyle = Record<string, string | number>;
type OgChild = OgNode | string;

/** The subset of Satori's element tree that the card uses (shaped like a React element). */
export interface OgNode {
  type: string;
  key: null;
  props: {
    style?: OgStyle;
    children?: OgChild | readonly OgChild[];
  };
}

/** Share-image path of the home page or, with `slug`, of a product page. */
export function ogImagePath(lang: Lang, slug?: string): string {
  return slug ? `/og/projects/${slug}-${lang}.png` : `/og/home-${lang}.png`;
}

/** Alt text for the share image: the title, then the subtitle when there is one. */
export function ogImageAlt(card: Pick<OgCard, 'title' | 'subtitle'>): string {
  return card.subtitle ? `${card.title} – ${card.subtitle}` : card.title;
}

/** Shrinks long titles so they stay within two lines of the text column. */
export function ogTitleSize(title: string): number {
  const length = [...title].length;
  if (length <= 12) return 96;
  if (length <= 20) return 76;
  return 60;
}

/** First letter of the title, upper-cased; the product block uses it as a monogram. */
export function ogMonogram(title: string): string {
  const [first] = [...title.trim()];
  return first ? first.toLocaleUpperCase() : '';
}

function box(style: OgStyle, children?: OgNode['props']['children']): OgNode {
  return { type: 'div', key: null, props: { style: { display: 'flex', ...style }, children } };
}

const DISPLAY = ogFontStack('Bricolage Grotesque');
const BODY = ogFontStack('Be Vietnam Pro');
const FRAME_BORDER = `6px solid ${OG_COLORS.ink}`;
const HARD_SHADOW = `14px 14px 0 ${OG_COLORS.ink}`;

function chip(label: string): OgNode {
  return box(
    {
      padding: '8px 18px',
      border: `3px solid ${OG_COLORS.ink}`,
      background: OG_COLORS.surface,
      color: OG_COLORS.ink,
      fontFamily: BODY,
      fontWeight: 700,
      fontSize: 26,
    },
    label,
  );
}

function stackedBlock(color: string, left: number, top: number): OgNode {
  return box({
    position: 'absolute',
    left,
    top,
    width: 220,
    height: 220,
    background: color,
    border: FRAME_BORDER,
    boxShadow: HARD_SHADOW,
  });
}

function art(card: OgCard): OgNode {
  if (card.variant === 'home') {
    return box({ position: 'relative', width: 320, height: 380, flexShrink: 0 }, [
      stackedBlock(OG_COLORS.olive, 0, 0),
      stackedBlock(OG_COLORS.blue, 100, 120),
      stackedBlock(OG_COLORS.accent, 40, 180),
    ]);
  }
  return box(
    {
      width: 300,
      height: 300,
      flexShrink: 0,
      background: card.color,
      border: FRAME_BORDER,
      boxShadow: HARD_SHADOW,
      alignItems: 'center',
      justifyContent: 'center',
      color: OG_COLORS.bg,
      fontFamily: DISPLAY,
      fontWeight: 800,
      fontSize: 190,
    },
    ogMonogram(card.title),
  );
}

/** Element tree of the 1200x630 share card: cream paper, ink frame, hard shadow, product block. */
export function buildOgTree(card: OgCard): OgNode {
  const text = box(
    { flexDirection: 'column', flex: 1, justifyContent: 'center', paddingRight: 40, minWidth: 0 },
    [
      box(
        {
          fontFamily: BODY,
          fontWeight: 700,
          fontSize: 28,
          letterSpacing: 2,
          textTransform: 'uppercase',
          color: OG_COLORS.accentText,
        },
        card.eyebrow,
      ),
      box(
        {
          marginTop: 20,
          fontFamily: DISPLAY,
          fontWeight: 800,
          fontSize: ogTitleSize(card.title),
          lineHeight: 1.1,
          letterSpacing: -3,
          color: OG_COLORS.ink,
        },
        card.title,
      ),
      box(
        {
          marginTop: 24,
          fontFamily: BODY,
          fontWeight: 600,
          fontSize: 34,
          lineHeight: 1.4,
          color: OG_COLORS.muted,
          lineClamp: 3,
        },
        card.subtitle,
      ),
      ...(card.chips.length > 0
        ? [box({ marginTop: 32, gap: 12, flexWrap: 'wrap' }, card.chips.map(chip))]
        : []),
    ],
  );

  const footer = box(
    {
      marginTop: 16,
      justifyContent: 'space-between',
      fontFamily: BODY,
      fontWeight: 700,
      fontSize: 26,
      color: OG_COLORS.ink,
    },
    [box({}, card.host), box({}, '</>')],
  );

  return box(
    {
      width: OG_WIDTH,
      height: OG_HEIGHT,
      boxSizing: 'border-box',
      padding: 36,
      background: OG_COLORS.bg,
      flexDirection: 'column',
    },
    [
      box(
        {
          flex: 1,
          flexDirection: 'column',
          border: FRAME_BORDER,
          background: OG_COLORS.bg,
          padding: '40px 52px 32px',
        },
        [box({ flex: 1, alignItems: 'center' }, [text, art(card)]), footer],
      ),
    ],
  );
}
