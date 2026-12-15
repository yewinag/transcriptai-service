import { readFileSync } from 'node:fs';
import { youtubeDl } from 'youtube-dl-exec';

const TIMEOUT_MS = 45_000;

export interface CaptionFormat {
  ext?: string;
  url?: string;
}

/** A downloadable stream. Only audio language fields are used here. */
export interface MediaFormat {
  acodec?: string;
  language?: string | null;
  format_note?: string;
}

/** The parts of the yt-dlp info document that are used here. */
export interface VideoInfo {
  title?: string;
  channel?: string;
  uploader?: string;
  duration?: number;
  thumbnail?: string;
  live_status?: string;
  language?: string;
  formats?: MediaFormat[];
  subtitles?: Record<string, CaptionFormat[]>;
  automatic_captions?: Record<string, CaptionFormat[]>;
}

export type FetchVideoInfo = (url: string) => Promise<VideoInfo>;

// Injection token, so tests can replace the real program.
export const FETCH_VIDEO_INFO = Symbol('FETCH_VIDEO_INFO');

const COOKIE_HEADER = /^# (Netscape )?HTTP Cookie File/;

/** True when the text starts with the Netscape cookies.txt header. */
export function isNetscapeCookies(content: string): boolean {
  return COOKIE_HEADER.test(content);
}

// Fails at startup rather than on the first request. Never echo the contents:
// cookies are login credentials.
export function assertCookiesFile(path: string): void {
  let content: string;
  try {
    content = readFileSync(path, 'utf8');
  } catch (error) {
    throw new Error(`YT_DLP_COOKIES_FILE cannot be read: ${path}`, {
      cause: error,
    });
  }
  if (!isNetscapeCookies(content)) {
    throw new Error(
      'YT_DLP_COOKIES_FILE is not a Netscape-format cookies.txt file.',
    );
  }
}

export function createFetchVideoInfo(cookiesFile?: string): FetchVideoInfo {
  if (cookiesFile) assertCookiesFile(cookiesFile);
  const cookies = cookiesFile ? { cookies: cookiesFile } : {};

  return async (url) => {
    const info = await youtubeDl(
      url,
      {
        dumpSingleJson: true,
        skipDownload: true,
        noPlaylist: true,
        noWarnings: true,
        socketTimeout: 20,
        // YouTube pages need a JavaScript runtime.
        jsRuntimes: 'node',
        ...cookies,
      },
      { timeout: TIMEOUT_MS, killSignal: 'SIGKILL' },
    );
    if (typeof info === 'string') {
      throw new Error('yt-dlp returned no video information.');
    }
    return info as unknown as VideoInfo;
  };
}
