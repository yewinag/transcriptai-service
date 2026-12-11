// Original-language transcript.
import {
  BadGatewayException,
  ConflictException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { watchUrl } from '../../videos/video-check.js';
import { isUnfinished, toVideoDetails } from '../../videos/video-details.js';
import type { VideosRepository } from '../../videos/videos.repository.js';
import type { YouTubeClient } from '../../videos/youtube.client.js';
import { chooseOriginalTrack } from '../caption-track.js';
import { CaptionError, type ParsedCaptions, parseJson3 } from '../json3.js';
import {
  OriginalLanguageConflictError,
  type StoredTranscript,
  type TranscriptRepository,
} from '../transcript.repository.js';

export type Transcript = StoredTranscript & {
  url: string;
  source: 'database' | 'youtube';
};

export interface OriginalTranscriptDeps {
  youtube: Pick<YouTubeClient, 'getInfo' | 'download'>;
  videos: Pick<VideosRepository, 'save'>;
  transcripts: Pick<TranscriptRepository, 'findOriginal' | 'save'>;
}

const logger = new Logger('OriginalTranscript');

// Blank segments are stored for fidelity but are of no use to a reader.
export const present = (
  stored: StoredTranscript,
  source: Transcript['source'],
): Transcript => ({
  ...stored,
  url: watchUrl(stored.videoId),
  source,
  segments: stored.segments.filter((segment) => segment.text.trim()),
});

export function parse(videoId: string, raw: Buffer): ParsedCaptions {
  try {
    return parseJson3(raw);
  } catch (error) {
    if (!(error instanceof CaptionError)) throw error;
    logger.warn(`Bad captions for ${videoId}: ${error.message}`);
    throw new BadGatewayException('The captions could not be read.');
  }
}

/** From the database, or else from YouTube and then saved. */
export async function getOriginalTranscript(
  videoId: string,
  { youtube, videos, transcripts }: OriginalTranscriptDeps,
): Promise<Transcript> {
  const stored = await transcripts.findOriginal(videoId);
  if (stored) return present(stored, 'database');

  const info = await youtube.getInfo(videoId);
  const details = toVideoDetails(videoId, info);
  if (isUnfinished(details.liveStatus)) {
    throw new NotFoundException(
      'Captions are not ready for a live or upcoming video.',
    );
  }
  await videos.save(details);

  const track = chooseOriginalTrack(info);
  if (!track) {
    throw new NotFoundException(
      "No captions in the video's spoken language are available.",
    );
  }
  const raw = await youtube.download(track.url);
  const parsed = parse(videoId, raw);
  try {
    await transcripts.save(videoId, { track, parsed, raw });
  } catch (error) {
    if (error instanceof OriginalLanguageConflictError) {
      throw new ConflictException(error.message);
    }
    throw error;
  }

  const saved = await transcripts.findOriginal(videoId);
  if (!saved) throw new Error(`Transcript of ${videoId} was not saved.`);
  return present(saved, 'youtube');
}
