import { BadGatewayException, NotFoundException } from '@nestjs/common';
import { getOriginalTranscript } from './original-transcript.js';

const stored = {
  videoId: 'jNQXAC9IVRw',
  title: 'A video',
  language: 'en',
  languageCode: 'en',
  captionType: 'manual',
  segments: [
    { startMs: 0, endMs: 1, text: 'Hello' },
    { startMs: 1, endMs: 2, text: '\n' },
  ],
};
const info = {
  language: 'en',
  subtitles: {
    en: [{ ext: 'json3', url: 'https://www.youtube.com/api/timedtext' }],
  },
};
const captions = Buffer.from(
  JSON.stringify({
    events: [{ tStartMs: 0, dDurationMs: 1, segs: [{ utf8: 'Hello' }] }],
  }),
);

describe('getOriginalTranscript', () => {
  const youtube = { getInfo: vi.fn(), download: vi.fn() };
  const videos = { save: vi.fn() };
  const transcripts = { findOriginal: vi.fn(), save: vi.fn() };
  const get = () =>
    getOriginalTranscript('jNQXAC9IVRw', { youtube, videos, transcripts });

  beforeEach(() => {
    vi.resetAllMocks();
    youtube.getInfo.mockResolvedValue(info);
    youtube.download.mockResolvedValue(captions);
  });

  it('answers from the database without calling YouTube', async () => {
    transcripts.findOriginal.mockResolvedValue(stored);

    const result = await get();

    expect(result.source).toBe('database');
    expect(result.segments).toEqual([stored.segments[0]]);
    expect(youtube.getInfo).not.toHaveBeenCalled();
  });

  it('fetches, saves and returns a new transcript', async () => {
    transcripts.findOriginal
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(stored);

    const result = await get();

    expect(result.source).toBe('youtube');
    expect(videos.save).toHaveBeenCalledOnce();
    expect(transcripts.save).toHaveBeenCalledWith(
      'jNQXAC9IVRw',
      expect.objectContaining({ raw: captions }),
    );
  });

  it('reports a video without captions', async () => {
    youtube.getInfo.mockResolvedValue({ language: 'en' });

    await expect(get()).rejects.toThrow(NotFoundException);
    expect(transcripts.save).not.toHaveBeenCalled();
  });

  it('saves nothing when the caption file is bad', async () => {
    youtube.download.mockResolvedValue(Buffer.from('<html>'));

    await expect(get()).rejects.toThrow(BadGatewayException);
    expect(transcripts.save).not.toHaveBeenCalled();
  });
});
