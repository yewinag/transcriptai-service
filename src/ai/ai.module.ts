import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AuthModule } from '../auth/auth.module.js';
import { TranscriptModule } from '../transcript/transcript.module.js';
import { UsersModule } from '../users/users.module.js';
import { AiResultsRepository } from './ai-results.repository.js';
import { AiUsageRepository } from './ai-usage.repository.js';
import { AiController } from './ai.controller.js';
import { AI_SETTINGS, AiService, TEXT_GENERATOR } from './ai.service.js';
import { aiTarget, createOpenAiGenerator } from './openai-generator.js';
import { AiChatService } from './ai-chat.service.js';
import { AiConversationsRepository } from './ai-conversations.repository.js';

const providerSettings = (config: ConfigService) => ({
  apiKey: config.get<string>('AI_API_KEY'),
  model: config.get<string>('AI_MODEL'),
  baseUrl: config.get<string>('AI_BASE_URL'),
  jsonMode: config.get<string>('AI_JSON_MODE'),
});

@Module({
  imports: [AuthModule, TranscriptModule, UsersModule],
  controllers: [AiController],
  providers: [
    AiService,
    AiChatService,
    AiUsageRepository,
    AiResultsRepository,
    AiConversationsRepository,
    {
      provide: TEXT_GENERATOR,
      inject: [ConfigService],
      useFactory: (config: ConfigService) =>
        createOpenAiGenerator(providerSettings(config)),
    },
    {
      provide: AI_SETTINGS,
      inject: [ConfigService],
      useFactory: (config: ConfigService) => aiTarget(providerSettings(config)),
    },
  ],
})
export class AiModule {}
