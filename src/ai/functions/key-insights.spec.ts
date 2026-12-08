import { AiOutputError } from './generate-json.js';
import { extractKeyInsights } from './key-insights.js';

const input = {
  segments: [{ startMs: 2500, endMs: 4000, text: 'Sleep helps memory.' }],
  outputLanguage: 'en',
};
const answer = (items: unknown) => async () => JSON.stringify({ items });

describe('extractKeyInsights', () => {
  it('links each insight to its timestamp', async () => {
    const result = await extractKeyInsights(
      input,
      answer([{ text: 'Memory', seconds: 2 }]),
    );

    expect(result.items).toEqual([{ text: 'Memory', startMs: 2500 }]);
  });

  it('drops a copied line number from the text', async () => {
    const result = await extractKeyInsights(
      input,
      answer([{ text: '[2] Memory', seconds: 2 }]),
    );

    expect(result.items).toEqual([{ text: 'Memory', startMs: 2500 }]);
  });

  it.each([
    ['no items', []],
    ['an item without text', [{ seconds: 2 }]],
    ['an invented time', [{ text: 'x', seconds: 90 }]],
  ])('rejects %s', async (_name, items) => {
    await expect(extractKeyInsights(input, answer(items))).rejects.toThrow(
      AiOutputError,
    );
  });
});
