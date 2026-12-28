const TIKTOK_HOSTS = new Set(['tiktok.com', 'www.tiktok.com', 'm.tiktok.com']);

/**
 * The numeric video id of a `https://www.tiktok.com/@user/video/<id>` URL (query and trailing
 * slash allowed), or null for anything else: placeholders, profile links, photo posts (`/photo/<id>`, which the embed cannot show), short links (vm.tiktok.com)
 * and other sites. Only these ids can be shown in the in-page player.
 */
export function getTikTokVideoId(url: string): string | null {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
  if (!TIKTOK_HOSTS.has(parsed.hostname)) return null;
  const match = /^\/@[^/]+\/video\/(\d+)\/?$/.exec(parsed.pathname);
  return match?.[1] ?? null;
}

/** Embed URL of the TikTok player for a video id from {@link getTikTokVideoId}. */
export function getTikTokPlayerUrl(id: string): string {
  return `https://www.tiktok.com/player/v1/${encodeURIComponent(id)}?autoplay=1`;
}
