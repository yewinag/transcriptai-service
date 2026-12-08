import { BadRequestException } from '@nestjs/common';
import { requireVideoId, searchVideo } from './search-video.js';

describe('requireVideoId', () => {
  it.each(['jNQXAC9IVRw', 'https://youtu.be/jNQXAC9IVRw?si=x'])(
    'accepts %s',
    (input) => {
      expect(requireVideoId(input)).toBe('jNQXAC9IVRw');
    },
  );

  it('rejects anything else', () => {
    expect(() => requireVideoId('hello')).toThrow(BadRequestException);
  });
});

describe('searchVideo', () => {
  const youtube = { getInfo: vi.fn() };
  const videos = { find: vi.fn(), save: vi.fn() };
  const search = () => searchVideo('jNQXAC9IVRw', { youtube, videos });

  beforeEach(() => {
    vi.resetAllMocks();
    youtube.getInfo.mockResolvedValue({ title: 'From YouTube' });
  });

  it('returns a stored video without calling YouTube', async () => {
    videos.find.mockResolvedValue({ title: 'Stored' });

    expect(await search()).toEqual({ title: 'Stored', source: 'database' });
    expect(youtube.getInfo).not.toHaveBeenCalled();
  });

  it('fetches and saves a new video', async () => {
    expect(await search()).toMatchObject({
      title: 'From YouTube',
      source: 'youtube',
    });
    expect(videos.save).toHaveBeenCalledOnce();
  });

  it.each(['is_live', 'is_upcoming', 'post_live'])(
    'does not save a video that is %s',
    async (live_status) => {
      youtube.getInfo.mockResolvedValue({ live_status });

      await search();

      expect(videos.save).not.toHaveBeenCalled();
    },
  );
});
