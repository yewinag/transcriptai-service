import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiQuery, ApiSecurity, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard, UserId } from '../auth/jwt-auth.guard.js';
import { type HistoryPage, HistoryService } from './history.service.js';

@ApiTags('history')
@Controller('videos/history')
export class HistoryController {
  constructor(private readonly historyService: HistoryService) {}

  @Get()
  @UseGuards(JwtAuthGuard)
  @ApiSecurity({ api_key: [], bearer: [] })
  @ApiBearerAuth()
  @ApiQuery({ name: 'page', required: false, example: 1 })
  list(
    @UserId() userId: string,
    @Query('page') page?: string,
  ): Promise<HistoryPage> {
    return this.historyService.list(userId, page);
  }
}
