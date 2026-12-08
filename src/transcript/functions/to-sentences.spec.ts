import { MAX_SENTENCE_CHARS, toSentences } from './to-sentences.js';

const line = (startMs: number, endMs: number, text: string) => ({
  startMs,
  endMs,
  text,
});

describe('toSentences', () => {
  it('joins caption lines into sentences with their time range', () => {
    const sentences = toSentences([
      line(0, 2600, 'South Korea is introducing new'),
      line(1800, 4800, 'anti-cheating\nmeasures.'),
      line(4800, 5000, '\n'),
      line(5000, 7000, 'Why?'),
    ]);

    expect(sentences).toEqual([
      line(0, 4800, 'South Korea is introducing new anti-cheating measures.'),
      line(5000, 7000, 'Why?'),
    ]);
  });

  it('ends a Burmese sentence at its section mark', () => {
    const sentences = toSentences([
      line(0, 1, 'မင်္ဂလာပါ။'),
      line(1, 2, 'နေကောင်းလား။'),
    ]);

    expect(sentences).toHaveLength(2);
  });

  it('splits long text that has no punctuation', () => {
    const word = 'a'.repeat(MAX_SENTENCE_CHARS);

    expect(toSentences([line(0, 1, word), line(1, 2, 'b')])).toHaveLength(2);
  });
});
