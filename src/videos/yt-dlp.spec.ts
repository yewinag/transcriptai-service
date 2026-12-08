import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { youtubeDl } from 'youtube-dl-exec';
import { createFetchVideoInfo } from './yt-dlp.js';

vi.mock('youtube-dl-exec', () => ({ youtubeDl: vi.fn() }));

describe('createFetchVideoInfo', () => {
  const run = vi.mocked(youtubeDl);
  let directory: string;

  const file = (content: string) => {
    const path = join(directory, 'cookies.txt');
    writeFileSync(path, content);
    return path;
  };
  const flags = async (cookiesFile?: string) => {
    await createFetchVideoInfo(cookiesFile)('https://example.test');
    return run.mock.lastCall![1];
  };

  beforeEach(() => {
    directory = mkdtempSync(join(tmpdir(), 'cookies-'));
    run.mockResolvedValue({} as never);
  });

  afterEach(() => {
    rmSync(directory, { recursive: true });
  });

  it('sends no cookies unless a file is configured', async () => {
    expect(await flags()).not.toHaveProperty('cookies');
    expect(await flags('')).not.toHaveProperty('cookies');
  });

  it('passes a configured cookies file to yt-dlp', async () => {
    const path = file('# Netscape HTTP Cookie File\n');

    expect(await flags(path)).toHaveProperty('cookies', path);
  });

  it('rejects a missing file', () => {
    expect(() => createFetchVideoInfo(join(directory, 'none.txt'))).toThrow(
      'cannot be read',
    );
  });

  it('rejects a file in another format', () => {
    expect(() => createFetchVideoInfo(file('{"secret":1}'))).toThrow(
      'not a Netscape-format',
    );
  });
});
