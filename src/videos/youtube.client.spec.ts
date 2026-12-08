import {
  BadGatewayException,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { COOLDOWN_MS, YouTubeClient } from './youtube.client.js';

const CAPTIONS = 'https://www.youtube.com/api/timedtext';

describe('YouTubeClient', () => {
  const fetchInfo = vi.fn();
  const fetchFile = vi.fn();
  let client: YouTubeClient;

  beforeEach(() => {
    vi.resetAllMocks();
    vi.stubGlobal('fetch', fetchFile);
    client = new YouTubeClient(fetchInfo);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it.each([
    ['Video unavailable', NotFoundException],
    ['This video is unavailable', NotFoundException],
    ['Unable to extract data', BadGatewayException],
  ])('maps "%s"', async (message, expected) => {
    fetchInfo.mockRejectedValue(new Error(message));

    await expect(client.getInfo('jNQXAC9IVRw')).rejects.toThrow(expected);
  });

  it.each(['HTTP Error 429: Too Many Requests', 'confirm you’re not a bot'])(
    'pauses all YouTube requests after "%s"',
    async (message) => {
      vi.useFakeTimers();
      fetchInfo.mockRejectedValueOnce(new Error(message));

      await expect(client.getInfo('aaaaaaaaaaa')).rejects.toThrow(
        ServiceUnavailableException,
      );
      await expect(client.getInfo('bbbbbbbbbbb')).rejects.toThrow(
        ServiceUnavailableException,
      );
      await expect(client.download(CAPTIONS)).rejects.toThrow(
        ServiceUnavailableException,
      );
      expect(fetchInfo).toHaveBeenCalledOnce();
      expect(fetchFile).not.toHaveBeenCalled();

      vi.advanceTimersByTime(COOLDOWN_MS);
      fetchInfo.mockResolvedValueOnce({});
      await expect(client.getInfo('bbbbbbbbbbb')).resolves.toEqual({});
    },
  );

  it('downloads a caption file', async () => {
    fetchFile.mockResolvedValue(new Response('{"events":[]}'));

    const body = await client.download(CAPTIONS);

    expect(body.toString()).toBe('{"events":[]}');
  });

  it.each([
    ['an error status', new Response('no', { status: 403 })],
    ['an empty body', new Response('')],
  ])('rejects %s', async (_name, response) => {
    fetchFile.mockResolvedValue(response);

    await expect(client.download(CAPTIONS)).rejects.toThrow(
      BadGatewayException,
    );
  });

  it.each([
    'http://www.youtube.com/api/timedtext',
    'https://example.com/captions',
  ])('refuses to download from %s', async (url) => {
    await expect(client.download(url)).rejects.toThrow(BadGatewayException);
    expect(fetchFile).not.toHaveBeenCalled();
  });
});
