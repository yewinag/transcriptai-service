// Clean transcript: the same words, readable. Unlike the other features the
// answer is as long as the video, so a long transcript is sent in parts.
import { toSentences } from '../../transcript/functions/to-sentences.js';
import type { Segment } from '../../transcript/json3.js';
import {
  type AiInput,
  AiOutputError,
  generateJson,
  isText,
  objectSchema,
  plainText,
  type TextGenerator,
} from './generate-json.js';

// Characters of transcript in one request.
export const PART_CHARS = 20_000;
// An answer this much shorter than its part has left speech out.
const MIN_KEPT = 0.5;

const INSTRUCTION =
  'Rewrite this part of a transcript so it is easy to read. Keep everything ' +
  'that is said, in the same order and the same language: do not summarise, ' +
  'translate or add anything. Only fix punctuation, capital letters and ' +
  'obvious speech-recognition mistakes, and remove filler words, false ' +
  'starts and repeated words. Group it into short paragraphs. For each ' +
  'paragraph, give the number in brackets of the line where it starts, and ' +
  'do not put those numbers in the text. Format: {"paragraphs": ' +
  '[{"text": "...", "seconds": 0}]}';

const SCHEMA = objectSchema({
  paragraphs: {
    type: 'array',
    items: objectSchema({
      text: { type: 'string' },
      seconds: { type: 'integer' },
    }),
  },
});

export interface Paragraph {
  text: string;
  startMs: number;
}

/** Whole sentences, grouped so each group fits in one request. */
export function splitIntoParts(
  segments: Segment[],
  maxChars = PART_CHARS,
): Segment[][] {
  const parts: Segment[][] = [];
  let size = 0;
  for (const sentence of toSentences(segments)) {
    if (parts.length === 0 || size + sentence.text.length > maxChars) {
      parts.push([]);
      size = 0;
    }
    parts.at(-1)!.push(sentence);
    size += sentence.text.length;
  }
  return parts;
}

async function cleanPart(
  input: AiInput,
  generate: TextGenerator,
): Promise<Paragraph[]> {
  const { data, startAt } = await generateJson(
    input,
    INSTRUCTION,
    SCHEMA,
    generate,
  );
  const items = (data as { paragraphs?: unknown } | null)?.paragraphs;
  if (!Array.isArray(items) || items.length === 0) {
    throw new AiOutputError('The clean transcript is missing.');
  }
  const paragraphs = items.map(
    (item: { text?: unknown; seconds?: unknown } | null) => {
      const text = isText(item?.text) ? plainText(item.text) : '';
      if (!text) throw new AiOutputError('A paragraph has no text.');
      return { text, startMs: startAt(item?.seconds) };
    },
  );

  const length = (list: { text: string }[]) =>
    list.reduce((total, { text }) => total + text.length, 0);
  if (length(paragraphs) < length(input.segments) * MIN_KEPT) {
    throw new AiOutputError('The clean transcript leaves too much out.');
  }
  return paragraphs;
}

export async function cleanTranscript(
  input: AiInput,
  generate: TextGenerator,
): Promise<{ paragraphs: Paragraph[] }> {
  const parts = splitIntoParts(input.segments);
  if (parts.length === 0) {
    throw new AiOutputError('The transcript is empty.');
  }
  const paragraphs: Paragraph[] = [];
  // One at a time, so a failure stops the spending.
  for (const segments of parts) {
    paragraphs.push(...(await cleanPart({ ...input, segments }, generate)));
  }
  return { paragraphs };
}
