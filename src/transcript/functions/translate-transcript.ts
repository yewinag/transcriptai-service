// Translation. The translation service is passed in.
import type { Segment } from '../json3.js';
import { toSentences } from './to-sentences.js';

/** Returns one translation per input text, in the same order. */
export type Translator = (
  texts: string[],
  from: string,
  to: string,
) => Promise<string[]>;

export const BATCH_SIZE = 50;

export class TranslationError extends Error {}

export async function translateTranscript(
  transcript: { language: string; segments: Segment[] },
  targetLanguage: string,
  translate: Translator,
): Promise<{ language: string; segments: Segment[] }> {
  if (!/^[a-z]{2,3}$/.test(targetLanguage)) {
    throw new TranslationError(`Invalid language code: ${targetLanguage}`);
  }
  const sentences = toSentences(transcript.segments);
  if (targetLanguage === transcript.language) {
    return { language: targetLanguage, segments: sentences };
  }

  const segments: Segment[] = [];
  for (let from = 0; from < sentences.length; from += BATCH_SIZE) {
    const batch = sentences.slice(from, from + BATCH_SIZE);
    const texts = await translate(
      batch.map((sentence) => sentence.text),
      transcript.language,
      targetLanguage,
    );
    // A short or blank answer would pair text with the wrong timestamps.
    if (texts.length !== batch.length || texts.some((t) => !t?.trim())) {
      throw new TranslationError('The translation is incomplete.');
    }
    segments.push(...batch.map((s, i) => ({ ...s, text: texts[i] })));
  }
  return { language: targetLanguage, segments };
}
