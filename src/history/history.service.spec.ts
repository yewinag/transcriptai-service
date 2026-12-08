import { Logger } from '@nestjs/common';
import type { HistoryRepository } from './history.repository.js';
import { HistoryService, PAGE_SIZE } from './history.service.js';

describe('HistoryService', () => {
  const repository = { record: vi.fn(), list: vi.fn() };
  const service = new HistoryService(
    repository as unknown as HistoryRepository,
  );

  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('returns one page and says whether there are more', async () => {
    repository.list.mockResolvedValue(Array(PAGE_SIZE + 1).fill({}));

    const result = await service.list('7', '2');

    expect(repository.list).toHaveBeenCalledWith('7', PAGE_SIZE + 1, PAGE_SIZE);
    expect(result).toMatchObject({ page: 2, hasMore: true });
    expect(result.items).toHaveLength(PAGE_SIZE);
  });

  it.each([undefined, '0', '-1', 'abc', '1.5', ['2', '3']])(
    'reads page %j as the first',
    async (page) => {
      repository.list.mockResolvedValue([]);

      expect(await service.list('7', page)).toEqual({
        items: [],
        page: 1,
        hasMore: false,
      });
    },
  );

  it('logs a failed save instead of failing the request', async () => {
    const log = vi
      .spyOn(Logger.prototype, 'error')
      .mockImplementation(() => {});
    repository.record.mockRejectedValue(new Error('database down'));

    await expect(service.record('7', 'abc', 'url')).resolves.toBeUndefined();
    expect(log).toHaveBeenCalled();
  });
});
