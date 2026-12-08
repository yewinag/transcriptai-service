import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { UsersModule } from '../users/users.module.js';
import { AdminController } from './admin.controller.js';
import { AdminGuard } from './admin.guard.js';
import { AdminRepository } from './admin.repository.js';
import { AnalyticsRepository } from './analytics.repository.js';
import { AdminService } from './admin.service.js';

@Module({
  imports: [AuthModule, UsersModule],
  controllers: [AdminController],
  providers: [AdminService, AdminRepository, AnalyticsRepository, AdminGuard],
})
export class AdminModule {}
