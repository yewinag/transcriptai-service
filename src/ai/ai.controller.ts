import { Body, Controller, Headers, HttpCode, Post, UseGuards } from '@nestjs/common';
import { ApiBody, ApiSecurity, ApiTags } from '@nestjs/swagger';
import { UserId } from '../auth/jwt-auth.guard.js';
import { OptionalJwtGuard } from '../auth/optional-jwt.guard.js';
import {
  AI_TYPES,
  type AiRequest,
  type AiResult,
  AiService,
} from './ai.service.js';

@ApiTags('ai')
@Controller('ai')
export class AiController {
  constructor(
    private readonly aiService: AiService,
  ) {}

  // POST, not GET: each new result is a paid AI call.
  @Post()
  @HttpCode(200)
  @UseGuards(OptionalJwtGuard)
  @ApiBody({
    schema: {
      type: 'object',
      required: ['url', 'type'],
      properties: {
        url: { type: 'string', description: 'YouTube URL or video ID' },
        type: { type: 'string', enum: AI_TYPES },
        language: { type: 'string', example: 'my' },
      },
    },
  })
  create(
    @Body() body?: AiRequest,
    @UserId() userId?: string,
    // The guest's browser session token, from the website. Not needed when signed in.
    @Headers('x-guest-session') guestToken?: string,
  ): Promise<AiResult> {
    return this.aiService.create(body ?? {}, userId, guestToken);
  }

}
