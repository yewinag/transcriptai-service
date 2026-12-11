import { toVideoDetails } from './video-details.js';

const track = (query = '') => [
  { ext: 'json3', url: `https://www.youtube.com/api/timedtext?x=1${query}` },
];

describe('toVideoDetails', () => {
  it('reads metadata and tracks in every language', () => {
    const details = toVideoDetails('jNQXAC9IVRw', {
      title: 'A video',
      uploader: 'Someone',
      duration: 19,
      subtitles: { en: track(), de: track() },
      automatic_captions: { 'en-orig': track(), 'th-orig': track() },
    });

    expect(details).toMatchObject({
      url: 'https://www.youtube.com/watch?v=jNQXAC9IVRw',
      channelName: 'Someone',
      durationSeconds: 19,
      hasCaptions: true,
      captions: { manual: ['en', 'de'], automatic: ['en-orig', 'th-orig'] },
    });
  });

  it('reports a Thai-only video as having captions', () => {
    const details = toVideoDetails('jNQXAC9IVRw', {
      automatic_captions: { 'th-orig': track() },
    });

    expect(details).toMatchObject({
      hasCaptions: true,
      captions: { manual: [], automatic: ['th-orig'] },
    });
  });

  it('ignores tracks machine-translated from another language', () => {
    const details = toVideoDetails('jNQXAC9IVRw', {
      automatic_captions: { en: track('&tlang=en') },
    });

    expect(details).toMatchObject({
      hasCaptions: false,
      captions: { manual: [], automatic: [] },
    });
  });
});
