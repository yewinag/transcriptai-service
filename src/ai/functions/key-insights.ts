// Key insights, each linked to the moment it is said.
import {
  type AiInput,
  AiOutputError,
  generateJson,
  isText,
  objectSchema,
  plainText,
  type TextGenerator,
} from './generate-json.js';

const INSTRUCTION =
  'List the three to seven most useful points of the video. Use only what ' +
  'the transcript says. For each, give the number in brackets of the line ' +
  'it comes from. Format: {"items": [{"text": "...", "seconds": 0}]}';

const SCHEMA = objectSchema({
  items: {
    type: 'array',
    items: objectSchema({
      text: { type: 'string' },
      seconds: { type: 'integer' },
    }),
  },
});

export async function extractKeyInsights(
  input: AiInput,
  generate: TextGenerator,
): Promise<{ items: { text: string; startMs: number }[] }> {
  const { data, startAt } = await generateJson(
    input,
    INSTRUCTION,
    SCHEMA,
    generate,
  );
  const items = (data as { items?: unknown } | null)?.items;
  if (!Array.isArray(items) || items.length === 0) {
    throw new AiOutputError('The key insights are missing.');
  }
  return {
    items: items.map((item: { text?: unknown; seconds?: unknown } | null) => {
      const text = isText(item?.text) ? plainText(item.text) : '';
      if (!text) {
        throw new AiOutputError('An insight has no text.');
      }
      return { text, startMs: startAt(item?.seconds) };
    }),
  };
}
