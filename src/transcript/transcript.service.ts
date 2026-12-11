import {
  BadGatewayException,
  BadRequestException,
  Inject,
  Injectable,
  Logger,
} from '@nestjs/common';
import { requireVideoId } from '../videos/functions/search-video.js';
import { VideosRepository } from '../videos/videos.repository.js';
import { YouTubeClient } from '../videos/youtube.client.js';
import {
  getOriginalTranscript,
  type Transcript,
} from './functions/original-transcript.js';
import {
  type ReviewResult,
  reviewOriginal,
} from './functions/review-transcript.js';
import {
  translateTranscript,
  type Translator,
} from './functions/translate-transcript.js';
import { TranscriptRepository } from './transcript.repository.js';
import { isTranslationTarget } from './translation-targets.js';

// Injection token, so the translation service can be swapped.
export const TRANSLATOR = Symbol('TRANSLATOR');

@Injectable()
export class TranscriptService {
  private readonly logger = new Logger(TranscriptService.name);
  private readonly pending = new Map<string, Promise<Transcript>>();

  constructor(
    private readonly youtube: YouTubeClient,
    private readonly videos: VideosRepository,
    private readonly transcripts: TranscriptRepository,
    @Inject(TRANSLATOR) private readonly translator: Translator,
  ) {}

  /**
   * Sentences of the original transcript, in one of the translation targets.
   * Not saved. The original may be in any language.
   */
  async getTranslation(input: string, language: string): Promise<Transcript> {
    if (!isTranslationTarget(language)) {
      throw new BadRequestException('Unsupported language code.');
    }
    const original = await this.getTranscript(input);
    try {
      const translated = await translateTranscript(
        original,
        language,
        this.translator,
      );
      return { ...original, ...translated, languageCode: language };
    } catch (error) {
      this.logger.warn(`Translation failed: ${String(error)}`);
      throw new BadGatewayException(
        'Could not translate. Please try again later.',
      );
    }
  }

  /** The transcript of a video in its original language. */
  async getTranscript(input: string): Promise<Transcript> {
    const videoId = requireVideoId(input);
    let lookup = this.pending.get(videoId);
    if (!lookup) {
      lookup = getOriginalTranscript(videoId, {
        youtube: this.youtube,
        videos: this.videos,
        transcripts: this.transcripts,
      }).finally(() => this.pending.delete(videoId));
      this.pending.set(videoId, lookup);
    }
    return lookup;
  }

  /** Records the user's answer about the stored original; "no" fetches it again. */
  async reviewTranscript(
    input: string,
    correct: boolean,
  ): Promise<ReviewResult> {
    const videoId = requireVideoId(input);
    return reviewOriginal(videoId, correct, {
      youtube: this.youtube,
      transcripts: this.transcripts,
    });
  }
}
