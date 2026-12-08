import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_GUARD, Reflector } from '@nestjs/core';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { ApiKeyGuard } from './security/api-key.guard.js';
import { DatabaseModule } from './database/database.module.js';
import { UsersModule } from './users/users.module.js';
import { TranscriptModule } from './transcript/transcript.module.js';
import { VideosModule } from './videos/videos.module.js';
import { AiModule } from './ai/ai.module.js';
import { AuthModule } from './auth/auth.module.js';
import { HistoryModule } from './history/history.module.js';
import { AdminModule } from './admin/admin.module.js';
import { FeedbackModule } from './feedback/feedback.module.js';
import { SupportModule } from './support/support.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    DatabaseModule,
    UsersModule,
    TranscriptModule,
    VideosModule,
    AiModule,
    AuthModule,
    HistoryModule,
    AdminModule,
    FeedbackModule,
    SupportModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    // Applies to every route unless it is marked @Public().
    {
      provide: APP_GUARD,
      inject: [ConfigService, Reflector],
      useFactory: (config: ConfigService, reflector: Reflector) =>
        new ApiKeyGuard(config.get<string>('API_KEY'), reflector),
    },
  ],
})
export class AppModule {}
