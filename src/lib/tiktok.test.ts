import { describe, expect, it } from 'vitest';
import { getTikTokPlayerUrl, getTikTokVideoId } from './tiktok';

const ID = '7234567890123456789';

describe('getTikTokVideoId', () => {
  it('reads the id from a video URL', () => {
    expect(getTikTokVideoId(`https://www.tiktok.com/@intern-moi-hoc-giai-thuat/video/${ID}`)).toBe(
      ID,
    );
  });

  it('accepts a trailing slash, query string and fragment', () => {
    expect(getTikTokVideoId(`https://www.tiktok.com/@a.b_c/video/${ID}/`)).toBe(ID);
    expect(getTikTokVideoId(`https://www.tiktok.com/@a/video/${ID}?lang=vi&is_from_webapp=1`)).toBe(
      ID,
    );
    expect(getTikTokVideoId(`https://www.tiktok.com/@a/video/${ID}/?q=1#top`)).toBe(ID);
  });

  it('accepts the bare and mobile hosts and http', () => {
    expect(getTikTokVideoId(`https://tiktok.com/@a/video/${ID}`)).toBe(ID);
    expect(getTikTokVideoId(`https://m.tiktok.com/@a/video/${ID}`)).toBe(ID);
    expect(getTikTokVideoId(`http://www.tiktok.com/@a/video/${ID}`)).toBe(ID);
  });

  it('returns null for placeholders and non-video TikTok links', () => {
    expect(getTikTokVideoId('#')).toBeNull();
    expect(getTikTokVideoId('')).toBeNull();
    expect(getTikTokVideoId('https://www.tiktok.com/@intern-moi-hoc-giai-thuat')).toBeNull();
    expect(getTikTokVideoId('https://www.tiktok.com/')).toBeNull();
    expect(getTikTokVideoId(`https://vm.tiktok.com/${ID}`)).toBeNull();
    expect(getTikTokVideoId('https://www.tiktok.com/@a/video/')).toBeNull();
    // Photo posts do not play in TikTok's embed, so they stay plain links.
    expect(getTikTokVideoId(`https://www.tiktok.com/@a/photo/${ID}`)).toBeNull();
  });

  it('returns null for other hosts, look-alikes and non-numeric ids', () => {
    expect(getTikTokVideoId(`https://example.com/@a/video/${ID}`)).toBeNull();
    expect(getTikTokVideoId(`https://tiktok.com.evil.example/@a/video/${ID}`)).toBeNull();
    expect(getTikTokVideoId(`https://www.tiktok.com/@a/video/${ID}abc`)).toBeNull();
    expect(getTikTokVideoId('https://www.tiktok.com/@a/video/abc')).toBeNull();
    expect(getTikTokVideoId(`javascript:alert(1)//tiktok.com/@a/video/${ID}`)).toBeNull();
    expect(getTikTokVideoId(`mailto:a@tiktok.com`)).toBeNull();
  });
});

describe('getTikTokPlayerUrl', () => {
  it('builds the autoplaying player URL', () => {
    expect(getTikTokPlayerUrl(ID)).toBe(`https://www.tiktok.com/player/v1/${ID}?autoplay=1`);
  });
});
