// Same rules as extract_video_id() in Python reference: db/python/translate.py.
const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;
const PATH_PREFIXES = ['embed', 'shorts', 'live'];

function idFromUrl(value: string): string {
  if (!URL.canParse(value)) return '';
  const { hostname, pathname, searchParams } = new URL(value);
  const parts = pathname.split('/').filter(Boolean);

  if (hostname === 'youtu.be' || hostname === 'www.youtu.be') {
    return parts[0] ?? '';
  }
  // Exact domain or subdomain only: "notyoutube.com" is not YouTube.
  if (hostname !== 'youtube.com' && !hostname.endsWith('.youtube.com')) {
    return '';
  }
  if (pathname === '/watch') return searchParams.get('v') ?? '';
  return PATH_PREFIXES.includes(parts[0]) ? (parts[1] ?? '') : '';
}

/** Accepts a YouTube URL or an 11-character video ID. */
export function extractVideoId(input: string): string | null {
  const value = input.trim();
  if (VIDEO_ID.test(value)) return value;
  const id = idFromUrl(value);
  return VIDEO_ID.test(id) ? id : null;
}
