import type { VideosRepository } from './videos.repository.js';
import { VideosService } from './videos.service.js';
import type { YouTubeClient } from './youtube.client.js';

describe('VideosService', () => {
  it('shares one lookup between simultaneous requests', async () => {
    const find = vi.fn().mockResolvedValue({});
    const service = new VideosService(
      {} as YouTubeClient,
      { find } as unknown as VideosRepository,
    );

    await Promise.all([
      service.checkVideo('jNQXAC9IVRw'),
      service.checkVideo('https://youtu.be/jNQXAC9IVRw'),
    ]);

    expect(find).toHaveBeenCalledOnce();
  });
});
