// Live test: writes a temporary user and videos, then removes them.
import { randomBytes } from 'node:crypto';
import { ConfigModule } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { DatabaseModule } from './../src/database/database.module.js';
import { assertLocalDatabase } from './../src/database/seed/assert-local.js';
import { HistoryRepository } from './../src/history/history.repository.js';
import { User } from './../src/users/entities/user.entity.js';
import { VideoRequest } from './../src/videos/entities/video-request.entity.js';
import { Video } from './../src/videos/entities/video.entity.js';

describe('HistoryRepository (live MySQL)', () => {
  const email = `test-${randomBytes(8).toString('hex')}@example.com`;
  const ids = ['a', 'b'].map((prefix) =>
    `${prefix}_${randomBytes(8).toString('base64url')}`.slice(0, 11),
  );
  let moduleRef: TestingModule;
  let dataSource: DataSource;
  let repository: HistoryRepository;
  let userId: string;

  beforeAll(async () => {
    moduleRef = await Test.createTestingModule({
      imports: [ConfigModule.forRoot({ isGlobal: true }), DatabaseModule],
      providers: [HistoryRepository],
    }).compile();
    assertLocalDatabase(process.env.DB_HOST, process.env.NODE_ENV);
    dataSource = moduleRef.get<DataSource>(getDataSourceToken());
    repository = moduleRef.get(HistoryRepository);

    const { identifiers } = await dataSource.manager.insert(User, { email });
    userId = String(identifiers[0].id);
    for (const youtubeVideoId of ids) {
      await dataSource.manager.insert(Video, {
        youtubeVideoId,
        title: youtubeVideoId,
        metadataFetchedAt: new Date(),
      });
    }
  });

  afterAll(async () => {
    // The user's requests are deleted with the user.
    await dataSource?.manager.delete(User, { email });
    for (const youtubeVideoId of ids) {
      await dataSource?.manager.delete(Video, { youtubeVideoId });
    }
    await moduleRef?.close();
  });

  it('keeps one entry per video, the latest opened first', async () => {
    const [first, second] = ids;
    await repository.record(userId, first, 'url');
    await repository.record(userId, second, 'url');
    // Make the first one clearly older, then open it again.
    await dataSource.manager.update(
      VideoRequest,
      { userId },
      { completedAt: new Date('2026-01-01T00:00:00Z') },
    );
    await repository.record(userId, first, 'url');
    await repository.record(userId, 'not_stored_', 'url');

    const items = await repository.list(userId, 10, 0);

    expect(items.map((item) => item.videoId)).toEqual([first, second]);
    expect(items[0]).toMatchObject({ title: first, durationSeconds: null });
    // Stored and read as UTC.
    expect(Date.now() - items[0].lastViewedAt.getTime()).toBeLessThan(60_000);
    expect(items[1].lastViewedAt.toISOString()).toBe(
      '2026-01-01T00:00:00.000Z',
    );
    expect(await dataSource.manager.countBy(VideoRequest, { userId })).toBe(2);
    expect(await repository.list(userId, 1, 1)).toHaveLength(1);
  });
});
