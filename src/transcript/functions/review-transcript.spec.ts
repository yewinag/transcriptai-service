import { ConflictException, NotFoundException } from '@nestjs/common';
import {
  OriginalLanguageConflictError,
  RefetchLimitError,
} from '../transcript.repository.js';
import { reviewOriginal } from './review-transcript.js';

const stored = {
  videoId: 'jNQXAC9IVRw',
  title: 'A video',
  language: 'th',
  languageCode: 'th',
  captionType: 'automatic',
  segments: [{ startMs: 0, endMs: 1, text: 'สวัสดี' }],
};
const info = {
  language: 'th',
  automatic_captions: {
    'th-orig': [{ ext: 'json3', url: 'https://www.youtube.com/api/timedtext' }],
  },
};
const captions = Buffer.from(
  JSON.stringify({
    events: [{ tStartMs: 0, dDurationMs: 1, segs: [{ utf8: 'สวัสดี' }] }],
  }),
);

describe('reviewOriginal', () => {
  const youtube = { getInfo: vi.fn(), download: vi.fn() };
  const transcripts = {
    findOriginal: vi.fn(),
    replaceOriginal: vi.fn(),
    markCorrect: vi.fn(),
    refetchUsed: vi.fn(),
  };
  const review = (correct: boolean) =>
    reviewOriginal('jNQXAC9IVRw', correct, { youtube, transcripts });

  beforeEach(() => {
    vi.resetAllMocks();
    transcripts.findOriginal.mockResolvedValue(stored);
    transcripts.markCorrect.mockResolvedValue(true);
    transcripts.refetchUsed.mockResolvedValue(false);
    youtube.getInfo.mockResolvedValue(info);
    youtube.download.mockResolvedValue(captions);
    transcripts.replaceOriginal.mockResolvedValue({
      transcriptId: '2',
      unchanged: false,
    });
  });

  it('records a correct answer and keeps the transcript', async () => {
    expect(await review(true)).toEqual({ status: 'confirmed' });
    expect(transcripts.markCorrect).toHaveBeenCalledWith('jNQXAC9IVRw');
    expect(youtube.getInfo).not.toHaveBeenCalled();
    expect(transcripts.replaceOriginal).not.toHaveBeenCalled();
  });

  it('refuses a second re-fetch before calling YouTube', async () => {
    transcripts.refetchUsed.mockResolvedValue(true);

    await expect(review(false)).rejects.toThrow(ConflictException);
    expect(youtube.getInfo).not.toHaveBeenCalled();
    expect(transcripts.replaceOriginal).not.toHaveBeenCalled();
  });

  it('answers 409 when the database refuses a second re-fetch', async () => {
    transcripts.replaceOriginal.mockRejectedValue(new RefetchLimitError());

    await expect(review(false)).rejects.toThrow(ConflictException);
  });

  it('fetches again from YouTube when the user says it is not correct', async () => {
    const result = await review(false);

    expect(transcripts.replaceOriginal).toHaveBeenCalledWith(
      'jNQXAC9IVRw',
      expect.objectContaining({
        track: expect.objectContaining({ language: 'th', trackKey: 'th-orig' }),
      }),
    );
    expect(result).toMatchObject({ status: 'refetched', unchanged: false });
  });

  it('reports when YouTube returns the same captions', async () => {
    transcripts.replaceOriginal.mockResolvedValue({
      transcriptId: '2',
      unchanged: true,
    });

    expect(await review(false)).toMatchObject({ unchanged: true });
  });

  it('reports a video with no transcript to review', async () => {
    transcripts.findOriginal.mockResolvedValue(null);

    await expect(review(false)).rejects.toThrow(NotFoundException);
    expect(youtube.getInfo).not.toHaveBeenCalled();
  });

  it('reports a live video instead of replacing', async () => {
    youtube.getInfo.mockResolvedValue({ ...info, live_status: 'is_live' });

    await expect(review(false)).rejects.toThrow(NotFoundException);
    expect(transcripts.replaceOriginal).not.toHaveBeenCalled();
  });

  it('answers 409 when the fetched language differs from the stored one', async () => {
    transcripts.replaceOriginal.mockRejectedValue(
      new OriginalLanguageConflictError('th', 'en'),
    );

    await expect(review(false)).rejects.toThrow(ConflictException);
  });
});
