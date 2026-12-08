import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { AiSavedResult } from './entities/ai-saved-result.entity.js';

export interface AiResultKey {
  transcriptId: string;
  outputType: string;
  language: string;
}

export interface NewAiResult extends AiResultKey {
  videoId: string;
  content: object;
  provider: string;
  model: string;
}

@Injectable()
export class AiResultsRepository {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  async find(key: AiResultKey): Promise<object | null> {
    const { transcriptId, outputType, language } = key;
    const saved = await this.dataSource.manager.findOneBy(AiSavedResult, {
      transcriptId,
      outputType,
      language,
    });
    return saved?.content ?? null;
  }

  /** Keeps the first result if another server saved one meanwhile. */
  async save(result: NewAiResult): Promise<void> {
    await this.dataSource
      .createQueryBuilder()
      .insert()
      .into(AiSavedResult)
      .values(result)
      .orIgnore()
      .updateEntity(false)
      .execute();
  }
}
