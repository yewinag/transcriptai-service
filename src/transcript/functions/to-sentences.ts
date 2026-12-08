// Captions break mid-sentence and overlap. Translation and AI work better on
// whole sentences.
import type { Segment } from '../json3.js';

const SENTENCE_END = /[.!?…。！？።။]["'”’)\]]*$/;
export const MAX_SENTENCE_CHARS = 300;

const clean = (text: string) => text.replace(/\s+/g, ' ').trim();

export function toSentences(segments: Segment[]): Segment[] {
  const sentences: Segment[] = [];
  let current: Segment | null = null;

  for (const segment of segments) {
    const text = clean(segment.text);
    if (!text) continue;

    current = current
      ? {
          startMs: current.startMs,
          endMs: Math.max(current.endMs, segment.endMs),
          text: `${current.text} ${text}`,
        }
      : { startMs: segment.startMs, endMs: segment.endMs, text };

    // The length limit covers captions that have no punctuation.
    if (
      SENTENCE_END.test(current.text) ||
      current.text.length >= MAX_SENTENCE_CHARS
    ) {
      sentences.push(current);
      current = null;
    }
  }
  if (current) sentences.push(current);
  return sentences;
}
