import { BadRequestException } from '@nestjs/common';

export interface ReviewRequest {
  url: string;
  correct: boolean;
}

/** Checks the body of `POST /videos/transcript/review`: a url and a yes/no answer. */
export function parseReviewRequest(body: unknown): ReviewRequest {
  const value = body as { url?: unknown; correct?: unknown } | null;
  if (
    !value ||
    typeof value !== 'object' ||
    typeof value.url !== 'string' ||
    typeof value.correct !== 'boolean'
  ) {
    throw new BadRequestException(
      'Send { "url": "<YouTube URL or video ID>", "correct": true | false }.',
    );
  }
  return { url: value.url, correct: value.correct };
}
