import { type VideoDetails, watchUrl } from './video-check.js';
import type { CaptionFormat, VideoInfo } from './yt-dlp.js';

// A "tlang" parameter marks a machine translation from another language.
const isTranslated = (format: CaptionFormat) =>
  !!format.url &&
  URL.canParse(format.url) &&
  new URL(format.url).searchParams.has('tlang');

/** The JSON3 file of a track in its own language, if it has one. */
export const originalJson3 = (formats: CaptionFormat[] = []) =>
  formats.find((f) => f.ext === 'json3' && !isTranslated(f));

function englishTracks(tracks: VideoInfo['subtitles'] = {}): string[] {
  return Object.entries(tracks)
    .filter(([code]) => code === 'en' || code.startsWith('en-'))
    .filter(([, formats]) => originalJson3(formats))
    .map(([code]) => code);
}

export function toVideoDetails(videoId: string, info: VideoInfo): VideoDetails {
  const manual = englishTracks(info.subtitles);
  const automatic = englishTracks(info.automatic_captions);
  return {
    videoId,
    url: watchUrl(videoId),
    title: info.title ?? null,
    channelName: info.channel ?? info.uploader ?? null,
    durationSeconds: info.duration ?? null,
    thumbnailUrl: info.thumbnail ?? null,
    liveStatus: info.live_status ?? null,
    hasEnglishCaptions: manual.length > 0 || automatic.length > 0,
    englishCaptions: { manual, automatic },
  };
}

// Captions of these are not final yet.
export const isUnfinished = (liveStatus: string | null) =>
  ['is_live', 'is_upcoming', 'post_live'].includes(liveStatus ?? '');
