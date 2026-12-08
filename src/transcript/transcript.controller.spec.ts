import type { HistoryService } from '../history/history.service.js';
import { TranscriptController } from './transcript.controller.js';
import type { TranscriptService } from './transcript.service.js';

describe('TranscriptController', () => {
  const transcript = { videoId: 'jNQXAC9IVRw', url: 'https://watch' };
  const getTranscript = vi.fn();
  const record = vi.fn();
  const controller = new TranscriptController(
    { getTranscript } as unknown as TranscriptService,
    { record } as unknown as HistoryService,
  );

  beforeEach(() => {
    vi.resetAllMocks();
    getTranscript.mockResolvedValue(transcript);
  });

  it('passes the url on, and treats a repeated one as empty', async () => {
    await controller.get('jNQXAC9IVRw');
    await controller.get(['a', 'b']);

    expect(getTranscript.mock.calls).toEqual([['jNQXAC9IVRw'], ['']]);
  });

  it('saves history for a logged-in user only', async () => {
    await controller.get('jNQXAC9IVRw');
    expect(record).not.toHaveBeenCalled();

    await controller.get('jNQXAC9IVRw', '7');
    expect(record).toHaveBeenCalledWith('7', 'jNQXAC9IVRw', 'https://watch');
  });
});
