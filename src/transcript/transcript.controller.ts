import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBody, ApiQuery, ApiTags } from '@nestjs/swagger';
import { UserId } from '../auth/jwt-auth.guard.js';
import { OptionalJwtGuard } from '../auth/optional-jwt.guard.js';
import { HistoryService } from '../history/history.service.js';
import type { Transcript } from './functions/original-transcript.js';
import { parseReviewRequest } from './functions/parse-review.js';
import type { ReviewResult } from './functions/review-transcript.js';
import { TranscriptService } from './transcript.service.js';

@ApiTags('transcript')
@Controller('videos/transcript')
export class TranscriptController {
  constructor(
    private readonly transcriptService: TranscriptService,
    private readonly historyService: HistoryService,
  ) {}

  @Get('translate')
  @ApiQuery({ name: 'url', description: 'YouTube URL or video ID' })
  @ApiQuery({ name: 'to', description: 'Language code', example: 'my' })
  translate(
    @Query('url') url?: string | string[],
    @Query('to') to?: string | string[],
  ): Promise<Transcript> {
    return this.transcriptService.getTranslation(
      typeof url === 'string' ? url : '',
      typeof to === 'string' ? to : '',
    );
  }

  @Get()
  @UseGuards(OptionalJwtGuard)
  @ApiQuery({ name: 'url', description: 'YouTube URL or video ID' })
  async get(
    @Query('url') url?: string | string[],
    @UserId() userId?: string,
  ): Promise<Transcript> {
    const transcript = await this.transcriptService.getTranscript(
      typeof url === 'string' ? url : '',
    );
    if (userId) {
      await this.historyService.record(
        userId,
        transcript.videoId,
        transcript.url,
      );
    }
    return transcript;
  }

  // "correct: false" fetches the captions from YouTube again.
  @Post('review')
  @HttpCode(200)
  @ApiBody({
    schema: {
      type: 'object',
      required: ['url', 'correct'],
      properties: {
        url: { type: 'string', description: 'YouTube URL or video ID' },
        correct: { type: 'boolean', description: 'Is the transcript correct?' },
      },
    },
  })
  review(@Body() body: unknown): Promise<ReviewResult> {
    const { url, correct } = parseReviewRequest(body);
    return this.transcriptService.reviewTranscript(url, correct);
  }
}
