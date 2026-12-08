import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { HistoryModule } from '../history/history.module.js';
import { VideosModule } from '../videos/videos.module.js';
import { TranscriptController } from './transcript.controller.js';
import { TranscriptRepository } from './transcript.repository.js';
import { TranscriptService, TRANSLATOR } from './transcript.service.js';
import { googleTranslate } from './translators/google-translator.js';

@Module({
  imports: [VideosModule, AuthModule, HistoryModule],
  controllers: [TranscriptController],
  exports: [TranscriptService, TranscriptRepository],
  providers: [
    TranscriptService,
    TranscriptRepository,
    { provide: TRANSLATOR, useValue: googleTranslate },
  ],
})
export class TranscriptModule {}
