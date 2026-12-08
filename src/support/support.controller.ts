import { Body, Controller, Headers, HttpCode, Post, UseGuards } from '@nestjs/common';
import { ApiBody, ApiTags } from '@nestjs/swagger';
import { UserId } from '../auth/jwt-auth.guard.js';
import { OptionalJwtGuard } from '../auth/optional-jwt.guard.js';
import { SavedSupportConversation, SupportService } from './support.service.js';

@ApiTags('support')
@Controller('support')
export class SupportController {
  constructor(private readonly supportService: SupportService) {}

  // The website calls the agent itself and sends the finished chat here.
  @Post('conversations')
  @HttpCode(200)
  @UseGuards(OptionalJwtGuard)
  @ApiBody({
    schema: {
      type: 'object',
      required: ['messages'],
      properties: {
        agentConversationId: { type: 'string', nullable: true },
        messages: {
          type: 'array',
          items: {
            type: 'object',
            required: ['role', 'content'],
            properties: {
              role: { type: 'string', enum: ['customer', 'agent'] },
              content: { type: 'string' },
              sources: { type: 'array', items: {} },
            },
          },
        },
      },
    },
  })
  save(
    @Body() body: unknown,
    @UserId() userId?: string,
    @Headers('x-guest-session') guestToken?: string,
  ): Promise<SavedSupportConversation> {
    return this.supportService.save(body, userId, guestToken);
  }
}
