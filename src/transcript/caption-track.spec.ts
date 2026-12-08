import { chooseEnglishTrack } from './caption-track.js';

const json3 = (query = '') => [
  { ext: 'json3', url: `https://www.youtube.com/api/timedtext?x=1${query}` },
];

describe('chooseEnglishTrack', () => {
  it('prefers the uploaded English captions', () => {
    const track = chooseEnglishTrack({
      language: 'ko',
      subtitles: { en: json3(), ko: json3() },
      automatic_captions: { 'en-orig': json3() },
    });

    expect(track).toMatchObject({ language: 'en', source: 'manual', trackKey: 'en' });
  });

  it('uses automatic English captions of an English-spoken video', () => {
    const track = chooseEnglishTrack({
      language: 'en',
      subtitles: {},
      automatic_captions: { 'en-orig': json3(), 'ja-orig': json3() },
    });

    expect(track).toMatchObject({
      language: 'en',
      languageCode: 'en',
      trackKey: 'en-orig',
      source: 'asr',
    });
  });

  it('never returns a non-English track, even for a non-English video', () => {
    const track = chooseEnglishTrack({
      language: 'ar',
      subtitles: {},
      automatic_captions: { 'ar-orig': json3() },
    });

    expect(track).toBeNull();
  });

  it.each([
    ['only a non-English caption exists', { language: 'de', subtitles: { de: json3() } }],
    [
      'the English track is machine translated',
      { language: 'ar', automatic_captions: { en: json3('&tlang=en') } },
    ],
    [
      'the English track is a translation of Arabic speech',
      { language: 'ar', subtitles: {}, automatic_captions: { en: json3('&tlang=en') } },
    ],
  ])('returns null when %s', (_name, info) => {
    expect(chooseEnglishTrack(info)).toBeNull();
  });
});
