import {
  cleanTranscript,
  PART_CHARS,
  splitIntoParts,
} from './clean-transcript.js';
import { AiOutputError } from './generate-json.js';

const segment = (startMs: number, text: string) => ({
  startMs,
  endMs: startMs + 1000,
  text,
});
const input = {
  segments: [segment(2000, 'um so sleep helps memory.')],
  outputLanguage: 'en',
};
const answer = (paragraphs: unknown) => async () =>
  JSON.stringify({ paragraphs });

describe('splitIntoParts', () => {
  it('keeps every sentence, in order, within the size', () => {
    const segments = [0, 1, 2, 3, 4].map((n) =>
      segment(n * 1000, `Line ${n}.`),
    );

    const parts = splitIntoParts(segments, 15);

    expect(parts.map((part) => part.length)).toEqual([2, 2, 1]);
    expect(parts.flat().map((s) => s.startMs)).toEqual(
      segments.map((s) => s.startMs),
    );
  });

  it('has no parts for an empty transcript', () => {
    expect(splitIntoParts([])).toEqual([]);
  });
});

describe('cleanTranscript', () => {
  it('returns timed paragraphs without copied line numbers', async () => {
    const result = await cleanTranscript(
      input,
      answer([{ text: '[2] So sleep helps memory.', seconds: 2 }]),
    );

    expect(result.paragraphs).toEqual([
      { text: 'So sleep helps memory.', startMs: 2000 },
    ]);
  });

  it('cleans a long transcript part by part, in order', async () => {
    const long = 'a'.repeat(PART_CHARS - 1) + '.';
    const generate = vi
      .fn()
      .mockResolvedValueOnce(
        JSON.stringify({ paragraphs: [{ text: long, seconds: 0 }] }),
      )
      .mockResolvedValueOnce(
        JSON.stringify({ paragraphs: [{ text: 'The end.', seconds: 9 }] }),
      );

    const result = await cleanTranscript(
      {
        segments: [segment(0, long), segment(9000, 'The end.')],
        outputLanguage: 'en',
      },
      generate,
    );

    expect(generate).toHaveBeenCalledTimes(2);
    expect(result.paragraphs.map((p) => p.startMs)).toEqual([0, 9000]);
  });

  it.each([
    ['no paragraphs', []],
    ['a paragraph without text', [{ seconds: 2 }]],
    ['an invented time', [{ text: 'So sleep helps memory.', seconds: 90 }]],
    ['a summary instead', [{ text: 'Sleep.', seconds: 2 }]],
  ])('rejects %s', async (_name, paragraphs) => {
    await expect(cleanTranscript(input, answer(paragraphs))).rejects.toThrow(
      AiOutputError,
    );
  });
});
