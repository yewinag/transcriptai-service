import {
  BadGatewayException,
  BadRequestException,
  ForbiddenException,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  Logger,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { TranscriptRepository } from '../transcript/transcript.repository.js';
import { TranscriptService } from '../transcript/transcript.service.js';
import { GuestSessionsRepository } from '../users/guest-sessions.repository.js';
import { isGuestToken } from '../users/functions/guest-token.js';
import {
  tierOf,
  AI_LIMITS,
  canUseFeature,
  type Tier,
} from '../users/functions/plan-rules.js';
import { UsersRepository } from '../users/users.repository.js';
import { AiResultsRepository } from './ai-results.repository.js';
import { type AiOwner, AiUsageRepository } from './ai-usage.repository.js';
import { summarize } from './functions/ai-summary.js';
import {
  cleanTranscript,
  splitIntoParts,
} from './functions/clean-transcript.js';
import {
  AiBusyError,
  type AiInput,
  AiNotConfiguredError,
  AiOutputError,
  type TextGenerator,
} from './functions/generate-json.js';
import { extractKeyInsights } from './functions/key-insights.js';
import { writeStructuredNotes } from './functions/structured-notes.js';

// Injection token, so the AI service can be swapped.
export const TEXT_GENERATOR = Symbol('TEXT_GENERATOR');

export const AI_SETTINGS = Symbol('AI_SETTINGS');

export interface AiSettingsInUse {
  configured: boolean;
  provider: string;
  model: string;
}

class AiLimitError extends Error {}

/** Who is asking: the account's plan, or a guest with no account. */
interface Requester extends AiOwner {
  tier: Tier;
}

const errorCode = (error: unknown) => {
  if (error instanceof AiNotConfiguredError) return 'not_configured';
  if (error instanceof AiBusyError) return 'busy';
  if (error instanceof AiOutputError) return 'bad_answer';
  return 'provider_error';
};

// What a user can ask for.
const FEATURES = {
  summary: summarize,
  key_insights: extractKeyInsights,
  structured_notes: writeStructuredNotes,
  clean_transcript: cleanTranscript,
} satisfies Record<
  string,
  (input: AiInput, generate: TextGenerator) => Promise<object>
>;

export type AiType = keyof typeof FEATURES;
export const AI_TYPES = Object.keys(FEATURES) as AiType[];

// Longer videos would take too many provider calls for one request.
export const MAX_CLEAN_PARTS = 5;

export interface AiResult {
  videoId: string;
  type: AiType;
  language: string;
  content: object;
}

export interface AiRequest {
  url?: unknown;
  type?: unknown;
  language?: unknown;
}

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);
  // Requests being answered, so that two at once do not both pay.
  private readonly pending = new Map<string, Promise<AiResult>>();

  constructor(
    private readonly transcripts: TranscriptService,
    @Inject(TEXT_GENERATOR) private readonly generate: TextGenerator,
    @Inject(AI_SETTINGS) private readonly settings: AiSettingsInUse,
    private readonly usage: AiUsageRepository,
    private readonly saved: AiResultsRepository,
    private readonly stored: TranscriptRepository,
    private readonly users: UsersRepository,
    private readonly guests: GuestSessionsRepository,
  ) {}

  /**
   * `userId` is set for a signed-in user. Otherwise `guestToken` is the
   * browser's guest session token, sent by the website.
   */
  async create(
    { url, type, language }: AiRequest,
    userId?: string,
    guestToken?: string,
  ): Promise<AiResult> {
    if (!AI_TYPES.includes(type as AiType)) {
      throw new BadRequestException(
        `type must be one of: ${AI_TYPES.join(', ')}.`,
      );
    }
    if (
      language !== undefined &&
      !(typeof language === 'string' && /^[a-z]{2,3}$/.test(language))
    ) {
      throw new BadRequestException('language must be a code such as "my".');
    }
    const requester = await this.requesterOf(userId, guestToken);
    const transcript = await this.transcripts.getTranscript(
      typeof url === 'string' ? url : '',
    );
    const outputLanguage = language ?? transcript.language;
    if (type === 'clean_transcript') {
      if (outputLanguage !== transcript.language) {
        throw new BadRequestException(
          'A clean transcript stays in the language of the video.',
        );
      }
      if (splitIntoParts(transcript.segments).length > MAX_CLEAN_PARTS) {
        throw new BadRequestException(
          'This video is too long to clean for now.',
        );
      }
    }
    if (!canUseFeature(requester.tier, String(type))) {
      throw new ForbiddenException(
        requester.tier === 'guest'
          ? 'Sign in to use this AI feature.'
          : 'This AI feature is available on Pro.',
      );
    }
    const limit = AI_LIMITS[requester.tier];
    const key = `${transcript.videoId}:${String(type)}:${outputLanguage}`;

    let result = this.pending.get(key);
    if (!result) {
      result = this.savedOrNew(
        type as AiType,
        transcript.videoId,
        { segments: transcript.segments, outputLanguage },
        { userId: requester.userId, guestSessionId: requester.guestSessionId },
        limit,
      ).finally(() => this.pending.delete(key));
      this.pending.set(key, result);
    }
    return result;
  }

  /**
   * A signed-in user counts against their own plan. A guest counts against the
   * browser's guest session, which is started on the first request. A request
   * with neither is refused, so guests cannot share one pool.
   */
  private async requesterOf(userId?: string, guestToken?: string): Promise<Requester> {
    if (userId) {
      const plan = await this.users.currentPlan(userId);
      if (plan === null) throw new UnauthorizedException('Please sign in again.');
      return { tier: tierOf(plan), userId, guestSessionId: null };
    }
    if (!isGuestToken(guestToken)) {
      throw new BadRequestException('A guest session is required.');
    }
    return {
      tier: 'guest',
      userId: null,
      guestSessionId: await this.guests.touch(guestToken),
    };
  }

  /** From the database, or else from the AI and then saved. Saved results cost nothing and do not count. */
  private async savedOrNew(
    type: AiType,
    videoId: string,
    input: AiInput,
    owner: AiOwner,
    limit: number,
  ): Promise<AiResult> {
    const ref = await this.stored.findOriginalRef(videoId);
    if (!ref) throw new Error(`Transcript of ${videoId} is not stored.`);
    const { outputLanguage: language } = input;
    const key = {
      transcriptId: ref.transcriptId,
      outputType: type,
      language,
    };
    const content = await this.saved.find(key);
    if (content) return { videoId, type, language, content };

    const result = await this.run(type, videoId, input, owner, limit);
    const { provider, model } = this.settings;
    try {
      await this.saved.save({
        ...key,
        videoId: ref.videoId,
        content: result.content,
        provider,
        model,
      });
    } catch (error) {
      // The answer is paid for: give it to the user even so.
      this.logger.error(`AI result of ${videoId} not saved: ${String(error)}`);
    }
    return result;
  }

  /** One user request is one counted call, even when a clean transcript needs several provider calls. */
  private async run(
    type: AiType,
    videoId: string,
    input: AiInput,
    owner: AiOwner,
    limit: number,
  ): Promise<AiResult> {
    const { configured, provider, model } = this.settings;
    if (!configured) {
      throw this.toHttpError(
        new AiNotConfiguredError('AI_API_KEY is not set.'),
      );
    }

    // Counted before anything is sent to the provider.
    let callId: string | null;
    try {
      callId = await this.usage.reserve(
        {
          ...owner,
          youtubeVideoId: videoId,
          feature: type,
          outputLanguage: input.outputLanguage,
          provider,
          model,
        },
        limit,
      );
    } catch (error) {
      throw this.toHttpError(error);
    }
    if (callId === null) {
      throw this.toHttpError(new AiLimitError(`You are in the daily limit of ${limit} AI requests.`));
    }

    const startedAt = Date.now();
    let tokens = { inputTokens: 0, outputTokens: 0 };
    const generate: TextGenerator = (prompt) =>
      this.generate({
        ...prompt,
        onUsage: (used) => {
          tokens = {
            inputTokens: tokens.inputTokens + used.inputTokens,
            outputTokens: tokens.outputTokens + used.outputTokens,
          };
        },
      });

    try {
      const content = await FEATURES[type](input, generate);
      await this.finish(callId, {
        status: 'succeeded',
        ...tokens,
        durationMs: Date.now() - startedAt,
      });
      return { videoId, type, language: input.outputLanguage, content };
    } catch (error) {
      // A failed request is recorded but not counted against the limit.
      await this.finish(callId, {
        status: 'failed',
        errorCode: errorCode(error),
        ...tokens,
        durationMs: Date.now() - startedAt,
      });
      throw this.toHttpError(error);
    }
  }

  private async finish(
    id: string,
    outcome: Parameters<AiUsageRepository['finish']>[1],
  ): Promise<void> {
    try {
      await this.usage.finish(id, outcome);
    } catch (error) {
      // The call is already made; do not throw away a paid answer.
      this.logger.error(`AI call ${id} not updated: ${String(error)}`);
    }
  }

  private toHttpError(error: unknown): HttpException {
    this.logger.warn(`AI generation failed: ${String(error)}`);
    if (error instanceof AiLimitError) {
      return new HttpException(
        'You have reached your AI limit for this 24-hour period. Please try again later.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    if (error instanceof AiNotConfiguredError) {
      return new ServiceUnavailableException('AI features are not set up yet.');
    }
    if (error instanceof AiBusyError) {
      return new ServiceUnavailableException(
        'The AI service is busy. Please try again later.',
      );
    }
    return new BadGatewayException(
      'Could not create the result. Please try again later.',
    );
  }
}
