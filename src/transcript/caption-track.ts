import { originalJson3 } from '../videos/video-details.js';
import type { VideoInfo } from '../videos/yt-dlp.js';

export interface CaptionTrack {
  language: string; // always "en": English is the only transcript language stored
  languageCode: string; // as YouTube reports it, e.g. "en-US"
  trackKey: string; // yt-dlp key, e.g. "en-orig"
  source: 'manual' | 'asr';
  url: string;
}

const ENGLISH = 'en';
const primary = (code: string) => code.split('-')[0].toLowerCase();

/** Machine translations carry a `tlang` parameter; they are not the video's own English. */
const isTranslated = (url: string) => new URL(url).searchParams.has('tlang');

/**
 * The video's English captions: the uploader's own first, otherwise automatic
 * ones made from English speech. Other languages and machine-translated
 * captions are ignored. Returns null when no English track qualifies.
 */
export function chooseEnglishTrack(info: VideoInfo): CaptionTrack | null {
  const find = (
    tracks: NonNullable<VideoInfo['subtitles']>,
    source: CaptionTrack['source'],
  ): CaptionTrack | null => {
    // Preferred first: "en-orig" (the speech itself), then plain "en", then regional variants.
    const rank = (key: string) =>
      key.endsWith('-orig') ? 0 : key === ENGLISH ? 1 : 2;
    const keys = Object.keys(tracks)
      .filter((key) => primary(key) === ENGLISH)
      .sort((a, b) => rank(a) - rank(b));
    for (const key of keys) {
      const url = originalJson3(tracks[key])?.url;
      if (url && !isTranslated(url)) {
        return {
          language: ENGLISH,
          languageCode: key.replace(/-orig$/, ''),
          trackKey: key,
          source,
          url,
        };
      }
    }
    return null;
  };

  return find(info.subtitles ?? {}, 'manual') ?? find(info.automatic_captions ?? {}, 'asr');
}
