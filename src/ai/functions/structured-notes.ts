// Structured notes: sections with points, in the order of the video.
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
  'Write study notes for the video as sections in the order they occur. Use ' +
  'only what the transcript says, with no filler. For each section, give ' +
  'the number in ' +
  'brackets of the line where it starts. Format: {"sections": ' +
  '[{"heading": "...", "seconds": 0, "points": ["..."]}]}';

interface Section {
  heading: string;
  startMs: number;
  points: string[];
}

const SCHEMA = objectSchema({
  sections: {
    type: 'array',
    items: objectSchema({
      heading: { type: 'string' },
      seconds: { type: 'integer' },
      points: { type: 'array', items: { type: 'string' } },
    }),
  },
});

export async function writeStructuredNotes(
  input: AiInput,
  generate: TextGenerator,
): Promise<{ sections: Section[] }> {
  const { data, startAt } = await generateJson(
    input,
    INSTRUCTION,
    SCHEMA,
    generate,
  );
  const sections = (data as { sections?: unknown } | null)?.sections;
  if (!Array.isArray(sections) || sections.length === 0) {
    throw new AiOutputError('The notes are missing.');
  }
  return {
    sections: sections
      .map((section: Record<string, unknown> | null) => {
        const { heading, points, seconds } = section ?? {};
        if (
          !isText(heading) ||
          !Array.isArray(points) ||
          points.length === 0 ||
          !points.every(isText)
        ) {
          throw new AiOutputError('A section of the notes is incomplete.');
        }
        return {
          heading: plainText(heading),
          points: points.map(plainText),
          startMs: startAt(seconds),
        };
      })
      .sort((a, b) => a.startMs - b.startMs),
  };
}
