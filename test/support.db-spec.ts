// Live test: saves and removes temporary support conversations in the local database.
import { randomBytes } from 'node:crypto';
import { ConfigModule } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource, In } from 'typeorm';
import { SupportConversation } from './../src/support/entities/support-conversation.entity.js';
import { SupportMessage } from './../src/support/entities/support-message.entity.js';
import { SupportRepository } from './../src/support/support.repository.js';
import { SupportService } from './../src/support/support.service.js';
import { GuestSessionsRepository } from './../src/users/guest-sessions.repository.js';
import { DatabaseModule } from './../src/database/database.module.js';
import { assertLocalDatabase } from './../src/database/seed/assert-local.js';

describe('SupportService (live MySQL)', () => {
  const made: string[] = [];
  let moduleRef: TestingModule;
  let dataSource: DataSource;
  let service: SupportService;

  beforeAll(async () => {
    moduleRef = await Test.createTestingModule({
      imports: [ConfigModule.forRoot({ isGlobal: true }), DatabaseModule],
      providers: [SupportService, SupportRepository, GuestSessionsRepository],
    }).compile();
    assertLocalDatabase(process.env.DB_HOST, process.env.NODE_ENV);
    dataSource = moduleRef.get<DataSource>(getDataSourceToken());
    service = moduleRef.get(SupportService);
  });

  afterAll(async () => {
    if (made.length) {
      await dataSource.manager.delete(SupportMessage, { conversationId: In(made) });
      await dataSource.manager.delete(SupportConversation, { id: In(made) });
    }
    await moduleRef?.close();
  });

  it('saves a guest chat with its messages in order, and a repeat save returns the same chat', async () => {
    const token = randomBytes(32).toString('base64url');
    const chat = {
      agentConversationId: `agent-${randomBytes(4).toString('hex')}`,
      messages: [
        { role: 'customer', content: 'Hello there' },
        { role: 'agent', content: 'Hi!', sources: [{ title: 'FAQ' }] },
      ],
    };
    const first = await service.save(chat, undefined, token);
    made.push(first.conversationId);
    const again = await service.save(chat, undefined, token);
    expect(again.conversationId).toBe(first.conversationId);

    const row = await dataSource.manager.findOneByOrFail(SupportConversation, { id: first.conversationId });
    expect(row.endedAt).not.toBeNull();
    expect(row.guestSessionId).not.toBeNull();
    const messages = await dataSource.manager.find(SupportMessage, {
      where: { conversationId: first.conversationId },
      order: { id: 'ASC' },
    });
    expect(messages.map((m) => [m.role, m.content])).toEqual([['customer', 'Hello there'], ['agent', 'Hi!']]);
    expect(messages[1].sources).toEqual([{ title: 'FAQ' }]);
  });

  it('keeps several chats for one guest', async () => {
    const token = randomBytes(32).toString('base64url');
    const a = await service.save({ messages: [{ role: 'customer', content: 'Chat A' }] }, undefined, token);
    const b = await service.save({ messages: [{ role: 'customer', content: 'Chat B' }] }, undefined, token);
    made.push(a.conversationId, b.conversationId);
    expect(a.conversationId).not.toBe(b.conversationId);
  });
});
