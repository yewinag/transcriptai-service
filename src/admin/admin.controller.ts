import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiSecurity, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard, UserId } from '../auth/jwt-auth.guard.js';
import { AdminGuard } from './admin.guard.js';
import { AdminService } from './admin.service.js';

// Every route needs the API key, a logged-in account, and the super admin role.
@ApiTags('admin')
@Controller('admin')
@UseGuards(JwtAuthGuard, AdminGuard)
@ApiSecurity({ api_key: [], bearer: [] })
@ApiBearerAuth()
export class AdminController {
  constructor(private readonly admin: AdminService) {}

  @Get('analytics')
  analytics(@Query() query: Record<string, unknown>) {
    return this.admin.analytics(query);
  }

  @Get('users')
  listUsers(@Query() query: Record<string, unknown>) {
    return this.admin.listUsers(query);
  }

  @Patch('users/:userId/plan')
  changePlan(
    @UserId() adminId: string,
    @Param('userId') userId: string,
    @Body() body: unknown,
  ) {
    return this.admin.changePlan(adminId, userId, body);
  }

  @Get('users/:userId')
  getUser(@Param('userId') userId: string) {
    return this.admin.getUser(userId);
  }

  @Get('users/:userId/plan-history')
  planHistory(@Param('userId') userId: string) {
    return this.admin.planHistory(userId);
  }

  @Get('ai-usage')
  listAiUsage(@Query() query: Record<string, unknown>) {
    return this.admin.listAiUsage(query);
  }

  @Get('ai-usage/:id')
  getAiUsage(@Param('id') id: string) {
    return this.admin.getAiUsage(id);
  }

  @Get('reviews')
  listReviews(@Query() query: Record<string, unknown>) {
    return this.admin.listReviews(query);
  }

  @Get('posts')
  listRecentPosts(@Query() query: Record<string, unknown>) {
    return this.admin.listRecentPosts(query);
  }

  @Get('support-conversations')
  listSupportConversations(@Query() query: Record<string, unknown>) {
    return this.admin.listSupportConversations(query);
  }

  @Get('support-conversations/:id')
  getSupportConversation(@Param('id') id: string) {
    return this.admin.getSupportConversation(id);
  }
}
