import { originalJson3 } from '../videos/video-details.js';
import type { VideoInfo } from '../videos/yt-dlp.js';

export interface CaptionTrack {
  language: string; // primary language of the speech, e.g. "th" (one row per language is stored)
  languageCode: string; // as YouTube reports it, e.g. "th-TH"
  trackKey: string; // yt-dlp key, e.g. "th-orig"
  source: 'manual' | 'asr';
  url: string;
}

// Used only when a video reports no language at all: the previous behaviour.
const FALLBACK_LANGUAGE = 'en';
const primary = (code: string) => code.split('-')[0].toLowerCase();

/** Machine translations carry a `tlang` parameter; they are not the video's own speech. */
const isTranslated = (url: string) => new URL(url).searchParams.has('tlang');

/**
 * The language of the audio track YouTube marks "original". Videos with dubbed
 * audio tracks have one; the uploader's language setting can disagree with it.
 */
function originalAudioLanguage(info: VideoInfo): string | null {
  const format = (info.formats ?? []).find(
    (f) =>
      f.acodec !== 'none' &&
      !!f.language &&
      /\boriginal\b/i.test(f.format_note ?? ''),
  );
  return format?.language ? primary(format.language) : null;
}

/**
 * The language the video is spoken in: the language of the audio track marked
 * "original", otherwise the language YouTube reports, otherwise the language
 * of its "-orig" automatic track, which is made from the speech itself.
 */
export function spokenLanguage(info: VideoInfo): string {
  const audio = originalAudioLanguage(info);
  if (audio) return audio;
  if (info.language) return primary(info.language);
  const orig = Object.keys(info.automatic_captions ?? {}).find((key) =>
    key.endsWith('-orig'),
  );
  return orig ? primary(orig) : FALLBACK_LANGUAGE;
}

/**
 * The original transcript of a video: captions in the language it is spoken in.
 * The uploader's own captions first, otherwise automatic ones. Captions in other
 * languages and machine-translated captions are ignored. Returns null when no
 * track in the spoken language qualifies.
 */
export function chooseOriginalTrack(info: VideoInfo): CaptionTrack | null {
  const language = spokenLanguage(info);
  const find = (
    tracks: NonNullable<VideoInfo['subtitles']>,
    source: CaptionTrack['source'],
  ): CaptionTrack | null => {
    // Preferred first: "-orig" (the speech itself), then the plain code, then regional variants.
    const rank = (key: string) =>
      key.endsWith('-orig') ? 0 : key === language ? 1 : 2;
    const keys = Object.keys(tracks)
      .filter((key) => primary(key) === language)
      .sort((a, b) => rank(a) - rank(b));
    for (const key of keys) {
      const url = originalJson3(tracks[key])?.url;
      if (url && !isTranslated(url)) {
        return {
          language,
          languageCode: key.replace(/-orig$/, ''),
          trackKey: key,
          source,
          url,
        };
      }
    }
    return null;
  };

  return (
    find(info.subtitles ?? {}, 'manual') ??
    find(info.automatic_captions ?? {}, 'asr')
  );
}
