import { createHash } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource, QueryFailedError } from 'typeorm';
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

    // English is the only stored transcript language; older non-English rows are ignored.
    const selection = await manager.findOne(VideoTranscriptSelection, {
      where: { videoId: video.id, role: 'original', language: 'en' },
      order: { createdAt: 'ASC' },
    });
    const transcript = await manager.findOne(VideoTranscript, {
      where: {
        videoId: video.id,
        role: 'original',
        language: 'en',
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
   * Stores the first transcript of a video that is already in `videos`.
   * Does nothing if another request stored it meanwhile.
   */
  async save(
    youtubeVideoId: string,
    { track, parsed, raw }: NewCaptions,
  ): Promise<void> {
    const now = new Date();
    try {
      await this.dataSource.transaction(async (manager) => {
        const video = await manager.findOneByOrFail(Video, { youtubeVideoId });
        const extraction = await manager.save(TranscriptExtraction, {
          videoId: video.id,
          status: 'completed',
          spokenLanguage: track.language,
          extractorVersion: EXTRACTOR_VERSION,
          startedAt: now,
          finishedAt: now,
        });
        const transcript = await manager.save(VideoTranscript, {
          videoId: video.id,
          extractionId: extraction.id,
          language: track.language,
          languageCode: track.languageCode,
          source: track.source,
          provider: 'youtube',
          trackKey: track.trackKey,
          segmentCount: parsed.segments.length,
          contentHash: contentHash(parsed.segments),
        });

        const rows = parsed.segments.map((segment, index) => ({
          ...segment,
          transcriptId: transcript.id,
          sequenceNo: index + 1,
        }));
        for (let from = 0; from < rows.length; from += CHUNK) {
          await manager.insert(
            TranscriptSegment,
            rows.slice(from, from + CHUNK),
          );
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
        await manager.insert(VideoTranscriptSelection, {
          videoId: video.id,
          language: track.language,
          role: 'original',
          transcriptId: transcript.id,
          selectedBy: 'policy',
        });
      });
    } catch (error) {
      if (!isDuplicate(error)) throw error;
    }
  }
}
