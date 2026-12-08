import { BadGatewayException, BadRequestException } from '@nestjs/common';
import type { VideosRepository } from '../videos/videos.repository.js';
import type { YouTubeClient } from '../videos/youtube.client.js';
import type { TranscriptRepository } from './transcript.repository.js';
import { TranscriptService } from './transcript.service.js';

describe('TranscriptService', () => {
  it('shares one lookup between simultaneous requests', async () => {
    const findOriginal = vi
      .fn()
      .mockResolvedValue({ videoId: 'jNQXAC9IVRw', segments: [] });
    const service = new TranscriptService(
      {} as YouTubeClient,
      {} as VideosRepository,
      { findOriginal } as unknown as TranscriptRepository,
      vi.fn(),
    );

    await Promise.all([
      service.getTranscript('jNQXAC9IVRw'),
      service.getTranscript('https://youtu.be/jNQXAC9IVRw'),
    ]);

    expect(findOriginal).toHaveBeenCalledOnce();
  });

  const build = (translator = vi.fn()) =>
    new TranscriptService(
      {} as YouTubeClient,
      {} as VideosRepository,
      {
        findOriginal: async () => ({
          videoId: 'jNQXAC9IVRw',
          language: 'en',
          segments: [{ startMs: 0, endMs: 1, text: 'Hello.' }],
        }),
      } as unknown as TranscriptRepository,
      translator,
    );

  it('translates the stored transcript', async () => {
    const service = build(vi.fn().mockResolvedValue(['မင်္ဂလာပါ။']));

    const result = await service.getTranslation('jNQXAC9IVRw', 'my');

    expect(result).toMatchObject({
      language: 'my',
      segments: [{ startMs: 0, endMs: 1, text: 'မင်္ဂလာပါ။' }],
    });
  });

  it('rejects an unknown language', async () => {
    await expect(build().getTranslation('jNQXAC9IVRw', 'zz')).rejects.toThrow(
      BadRequestException,
    );
  });

  it('reports a failing translation service', async () => {
    const service = build(vi.fn().mockRejectedValue(new Error('blocked')));

    await expect(service.getTranslation('jNQXAC9IVRw', 'my')).rejects.toThrow(
      BadGatewayException,
    );
  });
});
