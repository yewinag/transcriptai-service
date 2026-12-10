import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { GuestSessionsRepository } from '../users/guest-sessions.repository.js';
import { SupportService } from './support.service.js';
import type { SupportRepository } from './support.repository.js';

const GUEST = 'a'.repeat(43);
const NOW = new Date('2026-12-08T10:00:00Z');
const body = {
  agentConversationId: 'agent-1',
  messages: [
    { role: 'customer', content: 'Hi' },
    { role: 'agent', content: 'Hello' },
  ],
};

describe('SupportService.save', () => {
  const repo = { findByAgentConversation: vi.fn(), saveConversation: vi.fn(), updateConversation: vi.fn() };
  const guests = { touch: vi.fn() };
  let service: SupportService;

  beforeEach(() => {
    vi.resetAllMocks();
    guests.touch.mockResolvedValue('9');
    repo.saveConversation.mockResolvedValue('100');
    service = new SupportService(
      repo as unknown as SupportRepository,
      guests as unknown as GuestSessionsRepository,
    );
  });

  it('saves a signed-in user\'s chat under the user', async () => {
    repo.findByAgentConversation.mockResolvedValue(null);

    const result = await service.save(body, '5', undefined, NOW);

    expect(result).toEqual({ conversationId: '100' });
    expect(repo.saveConversation).toHaveBeenCalledWith(
      { userId: '5', guestSessionId: null },
      expect.objectContaining({ agentConversationId: 'agent-1', ended: true }),
      NOW,
    );
  });

  it('saves a guest\'s chat under the guest session', async () => {
    repo.findByAgentConversation.mockResolvedValue(null);
    await service.save(body, undefined, GUEST, NOW);
    expect(guests.touch).toHaveBeenCalledWith(GUEST);
    expect(repo.saveConversation).toHaveBeenCalledWith(
      { userId: null, guestSessionId: '9' },
      expect.objectContaining({ agentConversationId: 'agent-1' }),
      NOW,
    );
  });

  it('updates the saved chat instead of saving it twice', async () => {
    repo.findByAgentConversation.mockResolvedValue({ id: '77' });
    const result = await service.save({ ...body, ended: false }, '5', undefined, NOW);
    expect(result).toEqual({ conversationId: '77' });
    expect(repo.saveConversation).not.toHaveBeenCalled();
    expect(repo.updateConversation).toHaveBeenCalledWith(
      '77',
      expect.objectContaining({ agentConversationId: 'agent-1', ended: false }),
      NOW,
    );
  });

  it('saves a chat the agent never answered as new each time, since it has no id to match', async () => {
    await service.save({ messages: [{ role: 'customer', content: 'Hi' }] }, '5', undefined, NOW);
    expect(repo.findByAgentConversation).not.toHaveBeenCalled();
    expect(repo.saveConversation).toHaveBeenCalledOnce();
  });

  it('passes a thumbs vote through to the update', async () => {
    repo.findByAgentConversation.mockResolvedValue({ id: '77' });
    await service.save({ ...body, ended: false, satisfaction: 'dissatisfied' }, '5', undefined, NOW);
    expect(repo.updateConversation).toHaveBeenCalledWith(
      '77',
      expect.objectContaining({ satisfaction: 'dissatisfied' }),
      NOW,
    );
  });

  it('checks the owner for the repeat lookup, so one user cannot see another user\'s chat', async () => {
    repo.findByAgentConversation.mockResolvedValue(null);
    await service.save(body, '5', undefined, NOW);
    expect(repo.findByAgentConversation).toHaveBeenCalledWith({ userId: '5', guestSessionId: null }, 'agent-1');
  });

  it('refuses a chat from a browser with neither a login nor a guest session', async () => {
    await expect(service.save(body)).rejects.toThrow('A guest session is required.');
    expect(repo.saveConversation).not.toHaveBeenCalled();
  });
});
