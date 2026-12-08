import { toVideoDetails } from './video-details.js';

const track = (query = '') => [
  { ext: 'json3', url: `https://www.youtube.com/api/timedtext?x=1${query}` },
];

describe('toVideoDetails', () => {
  it('reads metadata and English tracks', () => {
    const details = toVideoDetails('jNQXAC9IVRw', {
      title: 'A video',
      uploader: 'Someone',
      duration: 19,
      subtitles: { en: track(), de: track() },
      automatic_captions: { 'en-orig': track() },
    });

    expect(details).toMatchObject({
      url: 'https://www.youtube.com/watch?v=jNQXAC9IVRw',
      channelName: 'Someone',
      durationSeconds: 19,
      hasEnglishCaptions: true,
      englishCaptions: { manual: ['en'], automatic: ['en-orig'] },
    });
  });

  it('ignores English machine-translated from another language', () => {
    const details = toVideoDetails('jNQXAC9IVRw', {
      automatic_captions: { en: track('&tlang=en') },
    });

    expect(details.hasEnglishCaptions).toBe(false);
  });
});
