import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { Feedback } from './entities/feedback.entity.js';

export type NewFeedback = Omit<Feedback, 'id' | 'createdAt'>;

@Injectable()
export class FeedbackRepository {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  /** Stores one submission and returns its id. Feedback is kept; nothing here updates or deletes it. */
  async insert(row: NewFeedback): Promise<string> {
    const repo = this.dataSource.getRepository(Feedback);
    const saved = await repo.save(repo.create(row));
    return saved.id;
  }
}
