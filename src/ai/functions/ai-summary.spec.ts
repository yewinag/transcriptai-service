import { summarize } from './ai-summary.js';
import { AiOutputError } from './generate-json.js';

const input = {
  segments: [{ startMs: 0, endMs: 1000, text: 'Hello.' }],
  outputLanguage: 'en',
};

describe('summarize', () => {
  it('returns the summary text', async () => {
    const result = await summarize(input, async () => '{"text":" Short. "}');

    expect(result).toEqual({ text: 'Short.' });
  });

  it.each(['{}', '{"text":""}', 'null'])('rejects %s', async (answer) => {
    await expect(summarize(input, async () => answer)).rejects.toThrow(
      AiOutputError,
    );
  });
});
