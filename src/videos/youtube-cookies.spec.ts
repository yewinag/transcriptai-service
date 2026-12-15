import { mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { materializeCookies, resolveCookiesFile } from './youtube-cookies.js';

const COOKIES = '# Netscape HTTP Cookie File\n.youtube.com\tTRUE\t/\tTRUE\t0\tPREF\tf6=40000000\n';
const encode = (text: string) => Buffer.from(text).toString('base64');

describe('materializeCookies', () => {
  let directory: string;
  const target = () => join(directory, 'cookies.txt');

  beforeEach(() => {
    directory = mkdtempSync(join(tmpdir(), 'cookies-b64-'));
  });

  afterEach(() => {
    rmSync(directory, { recursive: true });
  });

  it('returns undefined and writes nothing when no secret is set', () => {
    expect(materializeCookies(undefined, target())).toBeUndefined();
    expect(materializeCookies('   ', target())).toBeUndefined();
  });

  it('writes the decoded cookies file with owner-only permissions', () => {
    const path = materializeCookies(encode(COOKIES), target());

    expect(path).toBe(target());
    expect(readFileSync(target(), 'utf8')).toBe(COOKIES);
    expect(statSync(target()).mode & 0o777).toBe(0o600);
  });

  it('rejects a value that is not base64', () => {
    expect(() => materializeCookies('not base64!', target())).toThrow(
      'not valid base64',
    );
  });

  it('rejects base64 with a length that is not a multiple of four', () => {
    expect(() => materializeCookies('abcde', target())).toThrow(
      'not valid base64',
    );
  });

  it('rejects decoded content without the Netscape header, without echoing it', () => {
    const secret = 'SECRET-COOKIE-VALUE';
    let message = '';
    try {
      materializeCookies(encode(`${secret}\n`), target());
    } catch (error) {
      message = (error as Error).message;
    }

    expect(message).toContain('Netscape-format');
    expect(message).not.toContain(secret);
  });
});

describe('resolveCookiesFile', () => {
  let directory: string;
  const target = () => join(directory, 'cookies.txt');

  beforeEach(() => {
    directory = mkdtempSync(join(tmpdir(), 'cookies-resolve-'));
  });

  afterEach(() => {
    rmSync(directory, { recursive: true });
  });

  it('uses the file path setting when no secret is set', () => {
    expect(resolveCookiesFile(undefined, '/local/cookies.txt', target())).toBe(
      '/local/cookies.txt',
    );
  });

  it('returns undefined when neither setting is set', () => {
    expect(resolveCookiesFile(undefined, undefined, target())).toBeUndefined();
    expect(resolveCookiesFile('', '', target())).toBeUndefined();
  });

  it('writes the secret and returns its path', () => {
    expect(resolveCookiesFile(encode(COOKIES), undefined, target())).toBe(
      target(),
    );
    expect(readFileSync(target(), 'utf8')).toBe(COOKIES);
  });

  it('rejects both settings at once', () => {
    expect(() =>
      resolveCookiesFile(encode(COOKIES), '/local/cookies.txt', target()),
    ).toThrow('Set only one of');
  });
});
