import { translate } from 'google-translate-api-x';
import { googleTranslate } from './google-translator.js';

vi.mock('google-translate-api-x', () => ({
  translate: vi.fn(),
  isSupported: (code: string) => ['en', 'my'].includes(code),
}));

describe('googleTranslate', () => {
  const run = vi.mocked(translate);

  beforeEach(() => {
    run.mockReset();
    run.mockResolvedValue([{ text: 'a' }, { text: 'b' }] as never);
  });

  it('returns the translated texts in order', async () => {
    expect(await googleTranslate(['x', 'y'], 'en', 'my')).toEqual(['a', 'b']);
    expect(run).toHaveBeenCalledWith(
      ['x', 'y'],
      expect.objectContaining({ from: 'en', to: 'my' }),
    );
  });

  it('lets Google detect a source language it does not list', async () => {
    await googleTranslate(['x'], 'zz', 'my');

    expect(run).toHaveBeenCalledWith(
      ['x'],
      expect.objectContaining({ from: 'auto' }),
    );
  });
});
