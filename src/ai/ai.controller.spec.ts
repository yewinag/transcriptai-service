import { AiController } from './ai.controller.js';
import type { AiService } from './ai.service.js';

describe('AiController', () => {
  const create = vi.fn();
  const controller = new AiController({ create } as unknown as AiService);

  it('passes the choice on, even when there is no body', async () => {
    await controller.create({ url: 'x', type: 'summary' }, '7');
    await controller.create(undefined);

    expect(create.mock.calls).toEqual([
      [{ url: 'x', type: 'summary' }, '7', undefined],
      [{}, undefined, undefined],
    ]);
  });

  it('passes the guest session token on', async () => {
    const token = 'g'.repeat(43);
    await controller.create({ url: 'x', type: 'summary' }, undefined, token);

    expect(create).toHaveBeenLastCalledWith({ url: 'x', type: 'summary' }, undefined, token);
  });
});
