import { Body, Controller, Get, Headers, HttpCode, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiSecurity, ApiTags } from '@nestjs/swagger';
import { UserId } from '../auth/jwt-auth.guard.js';
import { JwtAuthGuard, type UserId as UserIdType } from '../auth/jwt-auth.guard.js';
import { OptionalJwtGuard } from '../auth/optional-jwt.guard.js';
import {
  AI_TYPES,
  type AiRequest,
  type AiResult,
  AiService,
} from './ai.service.js';
import { AiChatService } from './ai-chat.service.js';

@ApiTags('ai')
@Controller('ai')
export class AiController {
  constructor(
    private readonly aiService: AiService,
    private readonly chatService: AiChatService,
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

  // Chat with AI about a video's transcript
  @Post('chat/:videoId')
  @HttpCode(200)
  @UseGuards(JwtAuthGuard)
  @ApiSecurity({ api_key: [], bearer: [] })
  @ApiBearerAuth()
  @ApiBody({
    schema: {
      type: 'object',
      required: ['question'],
      properties: {
        question: { type: 'string', description: 'Question about the video transcript' },
      },
    },
  })
  chat(
    @Param('videoId') videoId: string,
    @Body('question') question: string,
    @UserId() userId: string,
  ) {
    return this.chatService.chat(userId, videoId, question);
  }

  // Get conversation history for a video
  @Get('chat/:videoId')
  @UseGuards(JwtAuthGuard)
  @ApiSecurity({ api_key: [], bearer: [] })
  @ApiBearerAuth()
  getConversation(
    @Param('videoId') videoId: string,
    @UserId() userId: string,
  ) {
    // For now, just return the chat endpoint response
    // Frontend will manage conversation IDs
    return { videoId, userId };
  }
}
