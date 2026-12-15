import { chmodSync, writeFileSync } from 'node:fs';
import { isNetscapeCookies } from './yt-dlp.js';

export const COOKIES_B64_SETTING = 'YT_DLP_COOKIES_B64';
export const COOKIES_FILE_SETTING = 'YT_DLP_COOKIES_FILE';
// Fixed path inside the container. /tmp is cleared on restart, so the file is rewritten on each boot.
export const COOKIES_TARGET_PATH = '/tmp/yt-dlp-cookies.txt';

const BASE64 = /^[A-Za-z0-9+/]+={0,2}$/;

/**
 * Decodes a base64 cookies.txt from a secret and writes it to `target` with
 * owner-only permissions. Returns the path written, or undefined when no secret is set.
 * Errors never include the cookie content.
 */
export function materializeCookies(
  encoded: string | undefined,
  target: string = COOKIES_TARGET_PATH,
): string | undefined {
  const value = encoded?.trim();
  if (!value) return undefined;
  if (!BASE64.test(value) || value.length % 4 !== 0) {
    throw new Error(`${COOKIES_B64_SETTING} is not valid base64.`);
  }
  const content = Buffer.from(value, 'base64').toString('utf8');
  if (!isNetscapeCookies(content)) {
    throw new Error(
      `${COOKIES_B64_SETTING} does not decode to a Netscape-format cookies.txt file.`,
    );
  }
  writeFileSync(target, content);
  chmodSync(target, 0o600);
  return target;
}

/**
 * Picks the cookies file yt-dlp should use. The base64 secret (used on Fly) is
 * written to a file first; the file path setting (used locally) is used as is.
 * Setting both is an error, because it is unclear which one should win.
 */
export function resolveCookiesFile(
  encoded: string | undefined,
  filePath: string | undefined,
  target: string = COOKIES_TARGET_PATH,
): string | undefined {
  if (encoded?.trim() && filePath?.trim()) {
    throw new Error(
      `Set only one of ${COOKIES_B64_SETTING} and ${COOKIES_FILE_SETTING}.`,
    );
  }
  return materializeCookies(encoded, target) ?? (filePath?.trim() || undefined);
}
