import { Body, Controller, Headers, Post, UseGuards } from '@nestjs/common';
import { ApiBody, ApiTags } from '@nestjs/swagger';
import { UserId } from '../auth/jwt-auth.guard.js';
import { OptionalJwtGuard } from '../auth/optional-jwt.guard.js';
import { FeedbackReceipt, FeedbackService } from './feedback.service.js';

@ApiTags('feedback')
@Controller('feedback')
export class FeedbackController {
  constructor(private readonly feedbackService: FeedbackService) {}

  @Post()
  @UseGuards(OptionalJwtGuard)
  @ApiBody({
    schema: {
      type: 'object',
      required: ['page', 'rating', 'title', 'description'],
      properties: {
        page: { type: 'string', enum: ['contact', 'result'] },
        rating: { type: 'integer', minimum: 1, maximum: 5 },
        title: { type: 'string', maxLength: 120 },
        description: { type: 'string', maxLength: 2000 },
        youtubeVideoId: { type: 'string', example: 'dQw4w9WgXcQ' },
      },
    },
  })
  submit(
    @Body() body: unknown,
    @UserId() userId?: string,
    // The guest's browser session token, from the website. Not needed when signed in.
    @Headers('x-guest-session') guestToken?: string,
  ): Promise<FeedbackReceipt> {
    return this.feedbackService.submit(body, userId, guestToken);
  }
}
