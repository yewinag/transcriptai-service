import { createHash } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource, type EntityManager, QueryFailedError } from 'typeorm';
import { Video } from '../videos/entities/video.entity.js';
import type { CaptionTrack } from './caption-track.js';
import { TranscriptExtraction } from './entities/transcript-extraction.entity.js';
import { TranscriptRawPayload } from './entities/transcript-raw-payload.entity.js';
import { TranscriptSegment } from './entities/transcript-segment.entity.js';
import { TranscriptWarning } from './entities/transcript-warning.entity.js';
import { VideoTranscriptSelection } from './entities/video-transcript-selection.entity.js';
import { VideoTranscript } from './entities/video-transcript.entity.js';
import type { ParsedCaptions, Segment } from './json3.js';

const EXTRACTOR_VERSION = 'nodejs-transcript-1';
const CHUNK = 500;

/** A video has one original transcript, so a second language cannot be stored. */
export class OriginalLanguageConflictError extends Error {
  readonly stored: string;
  readonly incoming: string;

  constructor(stored: string, incoming: string) {
    super(
      `The video already has its original transcript in "${stored}", not "${incoming}".`,
    );
    this.stored = stored;
    this.incoming = incoming;
  }
}

/** A video's transcript is fetched again at most once after "not correct". */
export class RefetchLimitError extends Error {
  constructor() {
    super('This transcript was already fetched again once.');
  }
}

export interface StoredTranscript {
  videoId: string;
  title: string | null;
  channelName: string | null;
  durationSeconds: number | null;
  thumbnailUrl: string | null;
  language: string;
  languageCode: string;
  captionType: 'manual' | 'automatic';
  segments: Segment[];
}

export interface NewCaptions {
  track: CaptionTrack;
  parsed: ParsedCaptions;
  raw: Buffer;
}

const sha256 = (value: string | Buffer) =>
  createHash('sha256').update(value).digest('hex');

// Same format as content_hash() in Python reference: db/python/app/db/canonical.py.
export const contentHash = (segments: Segment[]) =>
  sha256(JSON.stringify(segments.map((s) => [s.startMs, s.endMs, s.text])));

const isDuplicate = (error: unknown) =>
  error instanceof QueryFailedError &&
  (error.driverError as { code?: string }).code === 'ER_DUP_ENTRY';

@Injectable()
export class TranscriptRepository {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  /** Database ids of what `findOriginal` returns, to save things against. */
  async findOriginalRef(
    youtubeVideoId: string,
  ): Promise<{ videoId: string; transcriptId: string } | null> {
    const original = await this.findOriginalRow(youtubeVideoId);
    return (
      original && {
        videoId: original.video.id,
        transcriptId: original.transcript.id,
      }
    );
  }

  private async findOriginalRow(youtubeVideoId: string) {
    const { manager } = this.dataSource;
    const video = await manager.findOneBy(Video, { youtubeVideoId });
    if (!video) return null;

    // A video has one original transcript, in whatever language it is spoken in.
    const selection = await manager.findOne(VideoTranscriptSelection, {
      where: { videoId: video.id, role: 'original' },
      order: { createdAt: 'ASC' },
    });
    const transcript = await manager.findOne(VideoTranscript, {
      where: {
        videoId: video.id,
        role: 'original',
        status: 'completed',
        ...(selection && { id: selection.transcriptId }),
      },
      order: { id: 'DESC' },
    });
    return transcript && { video, transcript };
  }

  /** The default original-language transcript of a video, if stored. */
  async findOriginal(youtubeVideoId: string): Promise<StoredTranscript | null> {
    const original = await this.findOriginalRow(youtubeVideoId);
    if (!original) return null;
    const { video, transcript } = original;
    const { manager } = this.dataSource;

    const segments = await manager.find(TranscriptSegment, {
      where: { transcriptId: transcript.id },
      order: { sequenceNo: 'ASC' },
    });
    return {
      videoId: youtubeVideoId,
      title: video.title,
      channelName: video.channelName,
      durationSeconds: video.durationSeconds,
      thumbnailUrl: video.thumbnailUrl,
      language: transcript.language,
      languageCode: transcript.languageCode,
      captionType: transcript.source === 'manual' ? 'manual' : 'automatic',
      segments: segments.map(({ startMs, endMs, text }) => ({
        startMs,
        endMs,
        text,
      })),
    };
  }

  /**
   * Stores the original transcript of a video that is already in `videos`.
   * Does nothing if one in the same language is already stored, and refuses
   * one in another language: a video has only one original.
   */
  async save(youtubeVideoId: string, captions: NewCaptions): Promise<void> {
    try {
      await this.dataSource.transaction(async (manager) => {
        const video = await lockVideo(manager, youtubeVideoId);
        const stored = await manager.findOneBy(VideoTranscriptSelection, {
          videoId: video.id,
          role: 'original',
        });
        if (stored) {
          if (stored.language === captions.track.language) return;
          throw new OriginalLanguageConflictError(
            stored.language,
            captions.track.language,
          );
        }
        const transcriptId = await insertCaptions(manager, video.id, captions);
        await manager.insert(VideoTranscriptSelection, {
          videoId: video.id,
          language: captions.track.language,
          role: 'original',
          transcriptId,
          selectedBy: 'policy',
        });
      });
    } catch (error) {
      if (!isDuplicate(error)) throw error;
    }
  }

  /**
   * Replaces the stored original with a new fetch of the same language. The old
   * version is kept and marked withdrawn; the new one becomes the default.
   * Returns null when no original is stored. `unchanged` is true when the new
   * captions have the same text as the old version.
   */
  async replaceOriginal(
    youtubeVideoId: string,
    captions: NewCaptions,
  ): Promise<{ transcriptId: string; unchanged: boolean } | null> {
    return this.dataSource.transaction(async (manager) => {
      const video = await lockVideo(manager, youtubeVideoId);
      const selection = await manager.findOneBy(VideoTranscriptSelection, {
        videoId: video.id,
        role: 'original',
      });
      if (!selection) return null;
      if (selection.language !== captions.track.language) {
        throw new OriginalLanguageConflictError(
          selection.language,
          captions.track.language,
        );
      }

      // One re-fetch per video: a version already marked incorrect means it was used.
      const refetched = await manager.countBy(VideoTranscript, {
        videoId: video.id,
        role: 'original',
        reviewStatus: 'incorrect',
      });
      if (refetched > 0) throw new RefetchLimitError();

      const previous = await manager.findOneByOrFail(VideoTranscript, {
        id: selection.transcriptId,
      });
      await manager.update(
        VideoTranscript,
        { id: previous.id },
        {
          status: 'withdrawn',
          reviewStatus: 'incorrect',
          reviewedAt: new Date(),
        },
      );
      const transcriptId = await insertCaptions(manager, video.id, captions);
      await manager.update(
        VideoTranscriptSelection,
        { videoId: video.id, language: selection.language, role: 'original' },
        {
          transcriptId,
          selectedBy: 'user',
          reason:
            'Replaced after the user said the transcript was not correct.',
        },
      );
      return {
        transcriptId,
        unchanged:
          previous.contentHash === contentHash(captions.parsed.segments),
      };
    });
  }

  /** True when a version of this video was already answered "not correct". */
  async refetchUsed(youtubeVideoId: string): Promise<boolean> {
    const ref = await this.findOriginalRef(youtubeVideoId);
    if (!ref) return false;
    const count = await this.dataSource
      .getRepository(VideoTranscript)
      .countBy({ videoId: ref.videoId, reviewStatus: 'incorrect' });
    return count > 0;
  }

  /** Records "correct" on the stored original. False when none is stored. */
  async markCorrect(youtubeVideoId: string): Promise<boolean> {
    const ref = await this.findOriginalRef(youtubeVideoId);
    if (!ref) return false;
    await this.dataSource
      .getRepository(VideoTranscript)
      .update(
        { id: ref.transcriptId },
        { reviewStatus: 'correct', reviewedAt: new Date() },
      );
    return true;
  }
}

// Locks the video row, so two requests cannot both store or replace an original.
async function lockVideo(manager: EntityManager, youtubeVideoId: string) {
  return manager.findOneOrFail(Video, {
    where: { youtubeVideoId },
    lock: { mode: 'pessimistic_write' },
  });
}

// The next version in the same lineage (same video, language, source and track).
async function nextVersion(
  manager: EntityManager,
  videoId: string,
  track: CaptionTrack,
): Promise<number> {
  const row = await manager
    .createQueryBuilder(VideoTranscript, 't')
    .select('MAX(t.version)', 'max')
    .where('t.videoId = :videoId', { videoId })
    .andWhere('t.language = :language', { language: track.language })
    .andWhere('t.source = :source', { source: track.source })
    .andWhere('t.provider = :provider', { provider: 'youtube' })
    .andWhere('t.trackKey = :trackKey', { trackKey: track.trackKey })
    .andWhere('t.sourceTranscriptId IS NULL')
    .getRawOne<{ max: string | null }>();
  return Number(row?.max ?? 0) + 1;
}

// Writes an extraction, a transcript version, its segments, receipt and warnings.
// The caller decides whether this version becomes the default.
async function insertCaptions(
  manager: EntityManager,
  videoId: string,
  { track, parsed, raw }: NewCaptions,
): Promise<string> {
  const now = new Date();
  const extraction = await manager.save(TranscriptExtraction, {
    videoId,
    status: 'completed',
    spokenLanguage: track.language,
    extractorVersion: EXTRACTOR_VERSION,
    startedAt: now,
    finishedAt: now,
  });
  const transcript = await manager.save(VideoTranscript, {
    videoId,
    extractionId: extraction.id,
    language: track.language,
    languageCode: track.languageCode,
    source: track.source,
    provider: 'youtube',
    trackKey: track.trackKey,
    version: await nextVersion(manager, videoId, track),
    segmentCount: parsed.segments.length,
    contentHash: contentHash(parsed.segments),
  });

  const rows = parsed.segments.map((segment, index) => ({
    ...segment,
    transcriptId: transcript.id,
    sequenceNo: index + 1,
  }));
  for (let from = 0; from < rows.length; from += CHUNK) {
    await manager.insert(TranscriptSegment, rows.slice(from, from + CHUNK));
  }

  // A receipt only: the file itself is not kept.
  await manager.insert(TranscriptRawPayload, {
    transcriptId: transcript.id,
    format: 'json3',
    compression: 'gzip',
    sha256: sha256(raw),
    uncompressedBytes: raw.length,
    purgedAt: now,
  });
  const count = parsed.excluded.length;
  if (count > 0) {
    await manager.insert(TranscriptWarning, {
      transcriptId: transcript.id,
      code: 'whitespace_event_missing_duration',
      severity: 'warning',
      detail: `${count} line-break event${count === 1 ? '' : 's'} without a duration ${count === 1 ? 'was' : 'were'} not stored.`,
      data: { count, events: parsed.excluded },
    });
  }
  return transcript.id;
}
