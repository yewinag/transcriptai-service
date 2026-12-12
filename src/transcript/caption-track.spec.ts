import { chooseOriginalTrack, spokenLanguage } from './caption-track.js';

const json3 = (query = '') => [
  { ext: 'json3', url: `https://www.youtube.com/api/timedtext?x=1${query}` },
];

describe('chooseOriginalTrack', () => {
  it('prefers the uploaded captions in the spoken language', () => {
    const track = chooseOriginalTrack({
      language: 'ko',
      subtitles: { en: json3(), ko: json3() },
      automatic_captions: { 'ko-orig': json3() },
    });

    expect(track).toMatchObject({
      language: 'ko',
      trackKey: 'ko',
      source: 'manual',
    });
  });

  it('uses automatic captions in the spoken language of a Thai video', () => {
    const track = chooseOriginalTrack({
      language: 'th',
      subtitles: {},
      automatic_captions: { 'th-orig': json3(), en: json3('&tlang=en') },
    });

    expect(track).toMatchObject({
      language: 'th',
      languageCode: 'th',
      trackKey: 'th-orig',
      source: 'asr',
    });
  });

  it('ignores uploaded captions in other languages', () => {
    const track = chooseOriginalTrack({
      language: 'ar',
      subtitles: { en: json3() },
      automatic_captions: { 'ar-orig': json3() },
    });

    expect(track).toMatchObject({
      language: 'ar',
      trackKey: 'ar-orig',
      source: 'asr',
    });
  });

  it('keeps the regional code as languageCode', () => {
    const track = chooseOriginalTrack({
      language: 'pt-BR',
      automatic_captions: { 'pt-BR': json3() },
    });

    expect(track).toMatchObject({
      language: 'pt',
      languageCode: 'pt-BR',
      trackKey: 'pt-BR',
    });
  });

  it('falls back to English when the video reports no language', () => {
    const track = chooseOriginalTrack({ subtitles: { en: json3() } });

    expect(track).toMatchObject({
      language: 'en',
      trackKey: 'en',
      source: 'manual',
    });
  });

  it.each([
    [
      'only other-language captions exist',
      { language: 'de', subtitles: { fr: json3() } },
    ],
    [
      'the spoken-language track is machine translated',
      { language: 'ar', automatic_captions: { 'ar-orig': json3('&tlang=en') } },
    ],
    [
      'the video is Arabic and only an English translation exists',
      {
        language: 'ar',
        subtitles: {},
        automatic_captions: { en: json3('&tlang=en') },
      },
    ],
  ])('returns null when %s', (_name, info) => {
    expect(chooseOriginalTrack(info)).toBeNull();
  });
});

describe('spokenLanguage', () => {
  it('reads the language from the "-orig" track when none is reported', () => {
    expect(spokenLanguage({ automatic_captions: { 'ja-orig': json3() } })).toBe(
      'ja',
    );
  });

  it('prefers the reported language', () => {
    expect(
      spokenLanguage({
        language: 'my',
        automatic_captions: { 'en-orig': json3() },
      }),
    ).toBe('my');
  });

  it('prefers the language of the original audio track over the reported one', () => {
    // CXCrQcNXqT4: reported "ar", spoken English, with dubbed audio tracks.
    expect(
      spokenLanguage({
        language: 'ar',
        formats: [
          { acodec: 'mp4a.40.5', language: 'ar', format_note: '360p' },
          {
            acodec: 'opus',
            language: 'en-US',
            format_note: 'English (US) original (default), medium',
          },
        ],
        automatic_captions: { 'ar-orig': json3(), 'en-orig': json3() },
      }),
    ).toBe('en');
  });

  it('ignores audio tracks not marked original', () => {
    expect(
      spokenLanguage({
        language: 'my',
        formats: [{ acodec: 'opus', language: 'en', format_note: 'medium' }],
      }),
    ).toBe('my');
  });
});
