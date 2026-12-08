// AI summary.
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
  'Summarise the video in at most five sentences, so a reader can decide ' +
  'whether to watch it. Use only what the transcript says. ' +
  'Format: {"text": "..."}';

const SCHEMA = objectSchema({ text: { type: 'string' } });

export async function summarize(
  input: AiInput,
  generate: TextGenerator,
): Promise<{ text: string }> {
  const { data } = await generateJson(input, INSTRUCTION, SCHEMA, generate);
  const text = (data as { text?: unknown } | null)?.text;
  if (!isText(text)) throw new AiOutputError('The summary is missing.');
  return { text: plainText(text) };
}
