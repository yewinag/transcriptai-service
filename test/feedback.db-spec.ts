// Live test: stores and removes temporary feedback rows in the local database.
import { randomBytes } from 'node:crypto';
import { ConfigModule } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource, In } from 'typeorm';
import { Feedback } from './../src/feedback/entities/feedback.entity.js';
import { FeedbackRepository } from './../src/feedback/feedback.repository.js';
import { FeedbackService } from './../src/feedback/feedback.service.js';
import { GuestSessionsRepository } from './../src/users/guest-sessions.repository.js';
import { DatabaseModule } from './../src/database/database.module.js';
import { assertLocalDatabase } from './../src/database/seed/assert-local.js';

describe('FeedbackService (live MySQL)', () => {
  const made: string[] = [];
  let moduleRef: TestingModule;
  let dataSource: DataSource;
  let service: FeedbackService;

  beforeAll(async () => {
    moduleRef = await Test.createTestingModule({
      imports: [ConfigModule.forRoot({ isGlobal: true }), DatabaseModule],
      providers: [FeedbackService, FeedbackRepository, GuestSessionsRepository],
    }).compile();
    assertLocalDatabase(process.env.DB_HOST, process.env.NODE_ENV);
    dataSource = moduleRef.get<DataSource>(getDataSourceToken());
    service = moduleRef.get(FeedbackService);
  });

  afterAll(async () => {
    if (made.length) await dataSource.manager.delete(Feedback, { id: In(made) });
    await moduleRef?.close();
  });

  const body = { page: 'result', rating: 3, title: 'Live check', description: 'Stored by the live test.', youtubeVideoId: 'dQw4w9WgXcQ' };

  it('keeps a guest submission linked to the guest session', async () => {
    const { id } = await service.submit(body, undefined, randomBytes(32).toString('base64url'));
    made.push(id);

    const row = await dataSource.manager.findOneByOrFail(Feedback, { id });
    expect(row.guestSessionId).not.toBeNull();
    expect(row.userId).toBeNull();
    expect(row.youtubeVideoId).toBe('dQw4w9WgXcQ');
    expect(row.page).toBe('result');
    expect(row.rating).toBe(3);
  });

  it('keeps a submission linked to a signed-in user', async () => {
    const [user] = await dataSource.query('SELECT id FROM users ORDER BY id LIMIT 1');
    if (!user) return; // no users in the local database yet
    const { id } = await service.submit(
      { page: 'contact', rating: 5, title: 'Live user', description: 'From a signed-in user.' },
      String(user.id),
    );
    made.push(id);

    const row = await dataSource.manager.findOneByOrFail(Feedback, { id });
    expect(String(row.userId)).toBe(String(user.id));
    expect(row.guestSessionId).toBeNull();
    expect(row.youtubeVideoId).toBeNull();
  });
});
