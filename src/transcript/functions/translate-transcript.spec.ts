import {
  BATCH_SIZE,
  translateTranscript,
  TranslationError,
} from './translate-transcript.js';

const transcript = (count: number) => ({
  language: 'en',
  segments: Array.from({ length: count }, (_, i) => ({
    startMs: i * 1000,
    endMs: (i + 1) * 1000,
    text: `Line ${i}.`,
  })),
});
const fake = vi.fn(async (texts: string[]) => texts.map((t) => `my:${t}`));

describe('translateTranscript', () => {
  beforeEach(() => {
    fake.mockClear();
  });

  it('translates in batches and keeps the timestamps', async () => {
    const result = await translateTranscript(
      transcript(BATCH_SIZE + 1),
      'my',
      fake,
    );

    expect(fake).toHaveBeenCalledTimes(2);
    expect(result.language).toBe('my');
    expect(result.segments[BATCH_SIZE]).toEqual({
      startMs: BATCH_SIZE * 1000,
      endMs: (BATCH_SIZE + 1) * 1000,
      text: `my:Line ${BATCH_SIZE}.`,
    });
  });

  it('does not translate into the same language', async () => {
    await translateTranscript(transcript(1), 'en', fake);

    expect(fake).not.toHaveBeenCalled();
  });

  it.each([[[]], [['  ']]])('rejects the answer %j', async (answer) => {
    await expect(
      translateTranscript(transcript(1), 'my', async () => answer),
    ).rejects.toThrow(TranslationError);
  });

  it('rejects an invalid language code', async () => {
    await expect(
      translateTranscript(transcript(1), 'burmese!', fake),
    ).rejects.toThrow(TranslationError);
  });
});
