import { BadRequestException } from '@nestjs/common';

export const FEEDBACK_PAGES = ['contact', 'result'] as const;
export type FeedbackPage = (typeof FEEDBACK_PAGES)[number];

export const TITLE_MAX = 120;
export const DESCRIPTION_MAX = 2000;

/** A YouTube video ID: 11 characters from A-Z, a-z, 0-9, "_" and "-". */
const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/;

export interface FeedbackInput {
  page: FeedbackPage;
  rating: number;
  title: string;
  description: string;
  /** Only set for the result page. */
  youtubeVideoId: string | null;
}

/** Counts characters the way MySQL CHAR_LENGTH does (code points, not UTF-16 units). */
const charLength = (text: string): number => Array.from(text).length;

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * Checks a feedback submission from the website and returns the clean values.
 * Throws BadRequestException with the first problem found.
 */
export function parseFeedback(body: unknown): FeedbackInput {
  if (!isObject(body)) throw new BadRequestException('Feedback is required.');

  const { page, rating, title, description, youtubeVideoId } = body;

  if (!FEEDBACK_PAGES.includes(page as FeedbackPage)) {
    throw new BadRequestException('Feedback page must be contact or result.');
  }
  if (typeof rating !== 'number' || !Number.isInteger(rating) || rating < 1 || rating > 5) {
    throw new BadRequestException('Rating must be a whole number from 1 to 5.');
  }

  const cleanTitle = typeof title === 'string' ? title.trim() : '';
  if (cleanTitle === '' || charLength(cleanTitle) > TITLE_MAX) {
    throw new BadRequestException(`Title is required and must be at most ${TITLE_MAX} characters.`);
  }

  const cleanDescription = typeof description === 'string' ? description.trim() : '';
  if (cleanDescription === '' || charLength(cleanDescription) > DESCRIPTION_MAX) {
    throw new BadRequestException(
      `Description is required and must be at most ${DESCRIPTION_MAX} characters.`,
    );
  }

  let cleanVideoId: string | null = null;
  if (page === 'result' && youtubeVideoId !== undefined && youtubeVideoId !== null) {
    if (typeof youtubeVideoId !== 'string' || !YOUTUBE_ID.test(youtubeVideoId)) {
      throw new BadRequestException('YouTube video ID is not valid.');
    }
    cleanVideoId = youtubeVideoId;
  }

  return {
    page: page as FeedbackPage,
    rating,
    title: cleanTitle,
    description: cleanDescription,
    youtubeVideoId: cleanVideoId,
  };
}
