import { AiOutputError } from './generate-json.js';
import { writeStructuredNotes } from './structured-notes.js';

const input = {
  segments: [
    { startMs: 0, endMs: 1000, text: 'Intro.' },
    { startMs: 5000, endMs: 6000, text: 'Details.' },
  ],
  outputLanguage: 'en',
};
const answer = (sections: unknown) => async () => JSON.stringify({ sections });
const section = (heading: string, seconds: number) => ({
  heading,
  seconds,
  points: ['A point'],
});

describe('writeStructuredNotes', () => {
  it('returns sections in video order', async () => {
    const result = await writeStructuredNotes(
      input,
      answer([section('Later', 5), section('First', 0)]),
    );

    expect(result.sections.map((s) => [s.heading, s.startMs])).toEqual([
      ['First', 0],
      ['Later', 5000],
    ]);
  });

  it.each([
    ['no sections', []],
    ['a section without points', [{ heading: 'x', seconds: 0, points: [] }]],
    ['an invented time', [section('x', 77)]],
  ])('rejects %s', async (_name, sections) => {
    await expect(writeStructuredNotes(input, answer(sections))).rejects.toThrow(
      AiOutputError,
    );
  });
});
