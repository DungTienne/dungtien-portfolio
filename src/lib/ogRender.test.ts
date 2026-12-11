import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { OG_HEIGHT, OG_WIDTH, type OgCard } from './ogImage';
import { renderOgPng } from './ogRender';

const card: OgCard = {
  variant: 'project',
  eyebrow: 'Sản phẩm',
  title: 'Bức Tường',
  subtitle: 'Landing page kể chuyện về một ban nhạc',
  chips: ['v1.0.0'],
  color: '#5E6838',
  host: 'example.com',
};

describe('renderOgPng', () => {
  it('renders a PNG of the share-image size, with Vietnamese text', async () => {
    const png = await renderOgPng(card);
    const meta = await sharp(png).metadata();
    expect(meta).toMatchObject({ format: 'png', width: OG_WIDTH, height: OG_HEIGHT });
  });

  it('draws different pixels for different titles', async () => {
    const [a, b] = await Promise.all([
      renderOgPng(card),
      renderOgPng({ ...card, title: 'Dũng Tiến', variant: 'home' }),
    ]);
    expect(a.equals(b)).toBe(false);
  });
});
