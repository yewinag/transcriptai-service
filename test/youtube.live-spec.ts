// Live test: calls YouTube through the real yt-dlp program.
import type { VideosRepository } from './../src/videos/videos.repository.js';
import { VideosService } from './../src/videos/videos.service.js';
import { YouTubeClient } from './../src/videos/youtube.client.js';
import { createFetchVideoInfo } from './../src/videos/yt-dlp.js';

describe('Video check (live YouTube)', () => {
  const fetchVideoInfo = createFetchVideoInfo(process.env.YT_DLP_COOKIES_FILE);
  // Stores nothing, so every run really asks YouTube.
  const noDatabase = {
    find: async () => null,
    save: async () => {},
  } as unknown as VideosRepository;

  it('reads a public video', async () => {
    const result = await new VideosService(
      new YouTubeClient(fetchVideoInfo),
      noDatabase,
    ).checkVideo('https://www.youtube.com/watch?v=jNQXAC9IVRw');

    expect(result.title).toBe('Me at the zoo');
    expect(result.hasEnglishCaptions).toBe(true);
  }, 60_000);

  it('reports a video that does not exist', async () => {
    await expect(
      new VideosService(
        new YouTubeClient(fetchVideoInfo),
        noDatabase,
      ).checkVideo('aaaaaaaaaaa'),
    ).rejects.toThrow('This video is unavailable.');
  }, 60_000);
});
