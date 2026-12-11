import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import satori, { type Font } from 'satori';
import sharp from 'sharp';
import {
  buildOgTree,
  OG_HEIGHT,
  OG_SUBSETS,
  OG_WIDTH,
  ogFontName,
  type OgCard,
  type OgFamily,
} from './ogImage';

const FACES = [
  { family: 'Bricolage Grotesque', pkg: 'bricolage-grotesque', weight: 800 },
  { family: 'Be Vietnam Pro', pkg: 'be-vietnam-pro', weight: 600 },
  { family: 'Be Vietnam Pro', pkg: 'be-vietnam-pro', weight: 700 },
] as const satisfies readonly { family: OgFamily; pkg: string; weight: number }[];

let fontsPromise: Promise<Font[]> | undefined;

/**
 * Satori reads .woff/.ttf only (no woff2), so the Fonts API cache cannot be reused; the
 * @fontsource packages ship .woff next to .woff2. Resolved from the project root so the lookup
 * also works from the bundled build output.
 */
function loadFonts(): Promise<Font[]> {
  fontsPromise ??= (async () => {
    const require = createRequire(join(process.cwd(), 'package.json'));
    const fonts: Font[] = [];
    for (const { family, pkg, weight } of FACES) {
      for (const subset of OG_SUBSETS) {
        const file = require.resolve(
          `@fontsource/${pkg}/files/${pkg}-${subset}-${weight}-normal.woff`,
        );
        fonts.push({
          name: ogFontName(family, subset),
          data: await readFile(file),
          weight,
          style: 'normal',
        });
      }
    }
    return fonts;
  })();
  return fontsPromise;
}

/** Renders the share card to a 1200x630 PNG. Node only (reads font files, uses sharp). */
export async function renderOgPng(card: OgCard): Promise<Buffer> {
  const svg = await satori(buildOgTree(card), {
    width: OG_WIDTH,
    height: OG_HEIGHT,
    fonts: await loadFonts(),
  });
  return sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toBuffer();
}
