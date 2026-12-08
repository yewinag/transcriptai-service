// YouTube JSON3 to stored segments, following the approved text contract
// (db/TRANSCRIPT_DATA_MODEL_PROPOSAL.md, 3.9.2): text is kept exactly as
// decoded, and bad timing rejects the whole file instead of being guessed.
const MAX_MS = 4_294_967_295;

export interface Segment {
  startMs: number;
  endMs: number;
  text: string;
}

export interface ParsedCaptions {
  segments: Segment[];
  // Line-break events with no duration: left out and recorded as a warning.
  excluded: { position: number; start_ms: number }[];
}

export class CaptionError extends Error {}

const isMs = (value: unknown): value is number =>
  Number.isInteger(value) &&
  (value as number) >= 0 &&
  (value as number) <= MAX_MS;

function readEvents(raw: Buffer): Record<string, unknown>[] {
  let data: unknown;
  try {
    data = JSON.parse(raw.toString('utf8'));
  } catch (error) {
    throw new CaptionError('The caption file is not valid JSON.', {
      cause: error,
    });
  }
  const events = (data as { events?: unknown } | null)?.events;
  if (!Array.isArray(events)) {
    throw new CaptionError('The caption file has no events list.');
  }
  return events as Record<string, unknown>[];
}

function readText(segs: unknown[]): string {
  return segs
    .map((part) => {
      const text = (part as { utf8?: unknown } | null)?.utf8 ?? '';
      if (typeof text !== 'string') {
        throw new CaptionError('The caption file has malformed text.');
      }
      return text;
    })
    .join('');
}

export function parseJson3(raw: Buffer): ParsedCaptions {
  const segments: Segment[] = [];
  const excluded: ParsedCaptions['excluded'] = [];

  readEvents(raw).forEach((event, position) => {
    const segs = event?.segs;
    if (!Array.isArray(segs) || segs.length === 0) return;

    const text = readText(segs);
    const { tStartMs: start, dDurationMs: duration } = event;
    if (isMs(start) && !('dDurationMs' in event) && /^[\r\n]+$/.test(text)) {
      excluded.push({ position, start_ms: start });
      return;
    }
    if (!isMs(start) || !isMs(duration) || !isMs(start + duration)) {
      throw new CaptionError('The caption file has invalid timing.');
    }
    segments.push({ startMs: start, endMs: start + duration, text });
  });

  if (!segments.some((segment) => segment.text.trim())) {
    throw new CaptionError('The caption file contains no text.');
  }
  // Stable: events that start together keep their order.
  segments.sort((a, b) => a.startMs - b.startMs);
  return { segments, excluded };
}
