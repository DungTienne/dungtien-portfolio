import { describe, expect, it } from 'vitest';
import { useTranslations, type Lang } from '../i18n/utils';
import { buildRoomData, collectTextureText, parseRoomData, type RoomDataInput } from './roomData';

function makeInput(lang: Lang, overrides: Partial<RoomDataInput> = {}): RoomDataInput {
  return {
    lang,
    t: useTranslations(lang),
    profile: {
      role: { vi: 'Kỹ sư phần mềm', en: 'Software Engineer' },
      company: 'Acme',
      followers: 12_500,
      tiktokHandle: '@handle',
    },
    projects: [
      {
        title: 'DocRedactor',
        hook: 'Hook one',
        summary: 'Summary one',
        color: '#2F5D8A',
        version: 'v1.0.2',
      },
      { title: 'Bức Tường', hook: 'Hook two', summary: 'Summary two', color: '#5E6838' },
    ],
    services: Array.from({ length: 7 }, (_, i) => ({
      name: { vi: `Dịch vụ ${i}`, en: `Service ${i}` },
    })),
    videos: [{ title: { vi: 'Video một', en: 'Video one' } }],
    ...overrides,
  };
}

describe('buildRoomData', () => {
  it('builds Vietnamese cards with localized links and params filled', () => {
    const data = buildRoomData(makeInput('vi'));
    expect(data.monitor.title).toBe('Kỹ sư phần mềm tại Acme');
    expect(data.monitor.href).toBe('/#kinh-nghiem');
    expect(data.phone.card.body).toContain('12.000+');
    expect(data.phone.followers).toBe('12.000+ người theo dõi');
    expect(data.plane.href).toBe('/#lien-he');
    expect(data.board.card.href).toBe('/#dich-vu');
  });

  it('builds English cards with /en/ links', () => {
    const data = buildRoomData(makeInput('en'));
    expect(data.monitor.title).toBe('Software Engineer at Acme');
    expect(data.monitor.href).toBe('/en/#kinh-nghiem');
    expect(data.phone.card.body).toContain('12,000+');
    expect(data.phone.feed).toEqual(['Video one']);
    expect(data.board.heading).toBe('I take on:');
  });

  it('maps products to box texts, colour, version and card', () => {
    const [first, second] = buildRoomData(makeInput('vi')).products;
    expect(first).toMatchObject({
      name: 'DocRedactor',
      subtitle: 'Summary one',
      color: '#2F5D8A',
      version: 'v1.0.2',
    });
    expect(first?.card.body).toBe('Hook one');
    expect(first?.card.tip).toBe('→ DocRedactor');
    expect(first?.card.href).toBe('/#san-pham');
    expect(second?.version).toBeNull();
  });

  it('lists every service in the card but only the first five on the board', () => {
    const data = buildRoomData(makeInput('en'));
    expect(data.board.services).toHaveLength(5);
    expect(data.board.card.body.startsWith('Service 0, Service 1')).toBe(true);
    expect(data.board.card.body).toContain('Service 6');
  });
});

describe('collectTextureText', () => {
  it('includes every printed string so the font subsets can be loaded', () => {
    const text = collectTextureText(buildRoomData(makeInput('vi')));
    for (const part of ['@handle', 'Video một', 'Mình nhận làm:', 'Dịch vụ 0', 'Bức Tường']) {
      expect(text).toContain(part);
    }
  });
});

describe('parseRoomData', () => {
  it('round-trips the payload that is serialised into the data attribute', () => {
    const data = buildRoomData(makeInput('vi'));
    expect(parseRoomData(JSON.stringify(data))).toEqual(data);
  });

  it('returns null for missing, malformed or wrongly shaped input', () => {
    const data = buildRoomData(makeInput('vi'));
    expect(parseRoomData(undefined)).toBeNull();
    expect(parseRoomData('')).toBeNull();
    expect(parseRoomData('{not json')).toBeNull();
    expect(parseRoomData('[]')).toBeNull();
    expect(parseRoomData(JSON.stringify({ ...data, products: [{ name: 1 }] }))).toBeNull();
    expect(parseRoomData(JSON.stringify({ ...data, monitor: { title: 'x' } }))).toBeNull();
  });
});
