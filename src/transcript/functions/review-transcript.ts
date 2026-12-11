// The user's check of a stored original: "not correct" fetches it again from YouTube.
import { ConflictException, Logger, NotFoundException } from '@nestjs/common';
import { isUnfinished } from '../../videos/video-details.js';
import type { YouTubeClient } from '../../videos/youtube.client.js';
import { chooseOriginalTrack } from '../caption-track.js';
import {
  OriginalLanguageConflictError,
  RefetchLimitError,
  type TranscriptRepository,
} from '../transcript.repository.js';
import { type Transcript, parse, present } from './original-transcript.js';

export type ReviewResult =
  | { status: 'confirmed' }
  | { status: 'refetched'; unchanged: boolean; transcript: Transcript };

export interface ReviewDeps {
  youtube: Pick<YouTubeClient, 'getInfo' | 'download'>;
  transcripts: Pick<
    TranscriptRepository,
    'findOriginal' | 'replaceOriginal' | 'markCorrect' | 'refetchUsed'
  >;
}

const logger = new Logger('ReviewTranscript');

/**
 * `correct: true` records the answer and keeps the original. `correct: false`
 * keeps the stored version as withdrawn, fetches the captions again and makes
 * the new fetch the default. Each video can be fetched again once.
 */
export async function reviewOriginal(
  videoId: string,
  correct: boolean,
  { youtube, transcripts }: ReviewDeps,
): Promise<ReviewResult> {
  const stored = await transcripts.findOriginal(videoId);
  if (!stored) {
    throw new NotFoundException('There is no transcript to review.');
  }
  if (correct) {
    await transcripts.markCorrect(videoId);
    return { status: 'confirmed' };
  }
  // Checked before YouTube is called; replaceOriginal checks again under a lock.
  if (await transcripts.refetchUsed(videoId)) {
    throw new ConflictException(new RefetchLimitError().message);
  }

  const info = await youtube.getInfo(videoId);
  if (isUnfinished(info.live_status ?? null)) {
    throw new NotFoundException(
      'Captions are not ready for a live or upcoming video.',
    );
  }
  const track = chooseOriginalTrack(info);
  if (!track) {
    throw new NotFoundException(
      "No captions in the video's spoken language are available.",
    );
  }
  const raw = await youtube.download(track.url);
  const parsed = parse(videoId, raw);

  let replaced: Awaited<ReturnType<TranscriptRepository['replaceOriginal']>>;
  try {
    replaced = await transcripts.replaceOriginal(videoId, {
      track,
      parsed,
      raw,
    });
  } catch (error) {
    if (
      error instanceof OriginalLanguageConflictError ||
      error instanceof RefetchLimitError
    ) {
      throw new ConflictException(error.message);
    }
    throw error;
  }
  if (!replaced) {
    throw new NotFoundException('There is no transcript to review.');
  }

  const refreshed = await transcripts.findOriginal(videoId);
  if (!refreshed) throw new Error(`Transcript of ${videoId} was not saved.`);
  if (replaced.unchanged) {
    logger.log(`YouTube returned the same captions again for ${videoId}`);
  }
  return {
    status: 'refetched',
    unchanged: replaced.unchanged,
    transcript: present(refreshed, 'youtube'),
  };
}
