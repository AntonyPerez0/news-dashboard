import { STALE_MS } from './config';

export function timeAgo(ts: number): string {
  if (!ts) return '';
  const seconds = Math.max(0, (Date.now() - ts) / 1000);
  if (seconds < 60) return 'now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;
  return `${Math.floor(hours / 24)}d`;
}

/** True when a snapshot is too old to call current. Judged by the data's own
 *  timestamp, not by when the browser last fetched it — a successful fetch
 *  of a week-old snapshot is still stale. */
export function isStale(fetchedAt: number, now = Date.now()): boolean {
  return now - fetchedAt > STALE_MS;
}

/** Stories to put on the grid when only ones with a photo are wanted. A
 *  thin category is topped back up with photo-less stories, newest first,
 *  so tiles never run short (`min` covers the largest grid twice). */
export function withPhotos<T extends { image: string | null }>(items: T[], min = 24): T[] {
  const pictured = items.filter((item) => item.image);
  if (pictured.length >= min || pictured.length === items.length) return pictured;
  const wanted = new Set(pictured);
  for (const item of items) {
    if (wanted.size >= min) break;
    wanted.add(item);
  }
  return items.filter((item) => wanted.has(item)); // keeps the feed's order
}

/** The category after `current`, wrapping round; the first one when
 *  `current` is not in the list. */
export function nextCategory(categories: { key: string }[], current: string): string {
  const at = categories.findIndex((cat) => cat.key === current);
  return categories[(at + 1) % categories.length]?.key ?? current;
}

export function once(fn: () => void): () => void {
  let called = false;
  return () => {
    if (called) return;
    called = true;
    fn();
  };
}

/** Grid dimensions for a viewport: picks columns from the aspect ratio so
 *  every tile stays roughly square-ish, then fills rows to hold 12+ tiles. */
export function computeLayout(width: number, height: number): { rows: number; cols: number } {
  const aspect = width / Math.max(1, height);
  const cols = Math.min(6, Math.max(2, Math.round(Math.sqrt(12 * aspect))));
  const rows = Math.min(6, Math.max(2, Math.ceil(12 / cols)));
  return { rows, cols };
}

/** Publisher hostname for favicon/logos — prefers the resolved publisher
 *  site recorded during enrichment, falls back to the link's own host. */
export function siteHostOf(item: { link: string; site?: string }): string | null {
  const raw = item.site ? `https://${item.site}` : item.link;
  try {
    return new URL(raw).hostname.replace(/^www\./, '');
  } catch {
    return null;
  }
}

export function faviconUrl(host: string): string {
  return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=64`;
}

/** Widest photo a tile asks for. Tiles are at most about a third of a 4K
 *  screen across; this matches the 976px BBC variant the server picks. */
export const TILE_IMAGE_WIDTH = 960;

/** Scales a "W,H" / "WxH" pair down to `width`, keeping the aspect ratio.
 *  Null when it is already that small or not a pair of numbers. */
function scaledPair(w: string | undefined, h: string | undefined, width: number): [number, number] | null {
  const wide = Number(w);
  const high = Number(h);
  if (!(wide > width) || !(high > 0)) return null;
  return [width, Math.round((high * width) / wide)];
}

/**
 * A smaller copy of a publisher's photo, for CDNs whose URLs take a size
 * parameter (some feeds hand out 1920px or even 5000px originals). Every
 * rule below was checked against the live CDN; any other URL, and any URL
 * that is already small enough, comes back unchanged.
 */
export function tileImageUrl(src: string, width = TILE_IMAGE_WIDTH): string {
  let url: URL;
  try {
    url = new URL(src);
  } catch {
    return src;
  }
  const host = url.hostname;
  const params = url.searchParams;

  // WordPress Photon (Jetpack's i0-i3.wp.com) and Al Jazeera's WordPress:
  // ?resize=1920,1440
  if (host === 'www.aljazeera.com' || /^i[0-3]\.wp\.com$/.test(host)) {
    const pair = /^(\d+),(\d+)$/.exec(params.get('resize') ?? '');
    const scaled = pair && scaledPair(pair[1], pair[2], width);
    if (!scaled) return src;
    params.set('resize', scaled.join(','));
    return url.href;
  }

  // NPR's Brightspot image service: /resize/5000x3333!/
  if (host.endsWith('.brightspotcdn.com')) {
    return src.replace(/\/resize\/(\d+)x(\d+)(!?)\//, (match, w, h, bang) => {
      const scaled = scaledPair(w, h, width);
      return scaled ? `/resize/${scaled[0]}x${scaled[1]}${bang}/` : match;
    });
  }

  // IGN serves originals (often 4K) unless asked for ?width=
  if (host === 'assets-prd.ignimgs.com') {
    if (params.has('width')) return src;
    params.set('width', String(width));
    return url.href;
  }

  // The Verge (WordPress VIP) takes ?w=. Its feed HTML-escapes the query's
  // ampersands ("&#038;"), which turns the rest of it into a #fragment, so
  // put them back first.
  if (host === 'platform.theverge.com') {
    try {
      url = new URL(src.replace(/&#0?38;|&amp;/g, '&'));
    } catch {
      return src;
    }
    const current = Number(url.searchParams.get('w'));
    if (current && current <= width) return src;
    url.searchParams.set('w', String(width));
    return url.href;
  }

  return src;
}
