import {
  BadGatewayException,
  BadRequestException,
  ForbiddenException,
  HttpException,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import type { TranscriptRepository } from '../transcript/transcript.repository.js';
import type { TranscriptService } from '../transcript/transcript.service.js';
import type { GuestSessionsRepository } from '../users/guest-sessions.repository.js';
import type { UsersRepository } from '../users/users.repository.js';
import type { AiResultsRepository } from './ai-results.repository.js';
import type { AiUsageRepository } from './ai-usage.repository.js';
import {
  AiService,
  type AiSettingsInUse,
  MAX_CLEAN_PARTS,
} from './ai.service.js';
import { PART_CHARS } from './functions/clean-transcript.js';
import {
  AiBusyError,
  AiNotConfiguredError,
} from './functions/generate-json.js';

describe('AiService', () => {
  const generate = vi.fn();
  const getTranscript = vi.fn();
  const reserve = vi.fn();
  const finish = vi.fn();
  const currentPlan = vi.fn();
  const touch = vi.fn();
  const GUEST = 'g'.repeat(43);
  // Stands in for the ai_results table.
  const table = new Map<string, object>();
  const rowKey = (k: object) => {
    const { transcriptId, outputType, language } = k as Record<string, string>;
    return `${transcriptId}:${outputType}:${language}`;
  };
  const find = vi.fn();
  const save = vi.fn();
  const findOriginalRef = vi.fn();
  const settings: AiSettingsInUse = {
    configured: true,
    provider: 'openai',
    model: 'm',
  };
  const newService = (overrides: Partial<AiSettingsInUse> = {}) =>
    new AiService(
      { getTranscript } as unknown as TranscriptService,
      generate,
      { ...settings, ...overrides },
      { reserve, finish } as unknown as AiUsageRepository,
      { find, save } as unknown as AiResultsRepository,
      { findOriginalRef } as unknown as TranscriptRepository,
      { currentPlan } as unknown as UsersRepository,
      { touch } as unknown as GuestSessionsRepository,
    );
  let service: AiService;
  // A signed-in Pro user unless a test says otherwise.
  const summary = (language?: string, userId: string | undefined = '7') =>
    service.create({ url: 'jNQXAC9IVRw', type: 'summary', language }, userId);
  const feature = (type: string, userId?: string) =>
    service.create({ url: 'jNQXAC9IVRw', type }, userId);

  beforeEach(() => {
    generate.mockReset().mockResolvedValue('{"text":"Short."}');
    getTranscript.mockReset().mockResolvedValue({
      videoId: 'jNQXAC9IVRw',
      language: 'en',
      segments: [{ startMs: 0, endMs: 1, text: 'Hello.' }],
    });
    currentPlan.mockReset().mockResolvedValue('pro');
    touch.mockReset().mockResolvedValue('g1');
    reserve.mockReset().mockResolvedValue('1');
    finish.mockReset();
    table.clear();
    find.mockReset().mockImplementation(async (k) => table.get(rowKey(k)));
    save.mockReset().mockImplementation(async (row) => {
      table.set(rowKey(row), row.content);
    });
    findOriginalRef
      .mockReset()
      .mockResolvedValue({ videoId: '3', transcriptId: '4' });
    service = newService();
  });

  it('answers in the video language unless another is chosen', async () => {
    expect(await summary()).toEqual({
      videoId: 'jNQXAC9IVRw',
      type: 'summary',
      language: 'en',
      content: { text: 'Short.' },
    });
    expect((await summary('my')).language).toBe('my');
  });

  it('generates each choice only once', async () => {
    await Promise.all([summary(), summary()]);
    await summary();

    expect(generate).toHaveBeenCalledOnce();
  });

  it('saves the result with its transcript and model', async () => {
    await summary('my');

    expect(save).toHaveBeenCalledWith({
      videoId: '3',
      transcriptId: '4',
      outputType: 'summary',
      language: 'my',
      content: { text: 'Short.' },
      provider: 'openai',
      model: 'm',
    });
  });

  it('answers from the database without counting it again', async () => {
    await summary();
    service = newService({ configured: false });

    expect((await summary()).content).toEqual({ text: 'Short.' });
    expect(generate).toHaveBeenCalledOnce();
    expect(reserve).toHaveBeenCalledOnce();
  });

  it('does not pay if the saved results cannot be read', async () => {
    find.mockRejectedValueOnce(new Error('no table'));

    await expect(summary()).rejects.toThrow('no table');
    expect(generate).not.toHaveBeenCalled();
  });

  it('keeps the answer if it cannot be saved', async () => {
    save.mockRejectedValueOnce(new Error('db down'));

    await expect(summary()).resolves.toBeDefined();
  });

  it('saves nothing when the AI fails', async () => {
    generate.mockRejectedValueOnce(new Error('boom'));

    await expect(summary()).rejects.toThrow();
    expect(save).not.toHaveBeenCalled();
  });

  it.each([
    { url: 'jNQXAC9IVRw' },
    { url: 'jNQXAC9IVRw', type: 'poem' },
    { url: 'jNQXAC9IVRw', type: 'summary', language: 'Burmese' },
    { url: 'jNQXAC9IVRw', type: 'summary', language: 7 },
  ])('rejects %j before doing any work', async (request) => {
    await expect(service.create(request)).rejects.toThrow(BadRequestException);
    expect(getTranscript).not.toHaveBeenCalled();
    expect(generate).not.toHaveBeenCalled();
  });

  it.each([
    [new AiNotConfiguredError('no key'), ServiceUnavailableException],
    [new AiBusyError('slow down'), ServiceUnavailableException],
    [new Error('boom'), BadGatewayException],
  ])('maps "%s" and tries again next time', async (error, expected) => {
    generate.mockRejectedValueOnce(error);

    await expect(summary()).rejects.toThrow(expected);
    await expect(summary()).resolves.toBeDefined();
  });

  it('records who asked for what and what it cost', async () => {
    generate.mockImplementationOnce(async ({ onUsage }) => {
      onUsage({ inputTokens: 100, outputTokens: 9 });
      return '{"text":"Short."}';
    });

    await service.create({ url: 'jNQXAC9IVRw', type: 'summary' }, '7');

    expect(reserve).toHaveBeenCalledWith(
      {
        userId: '7',
        guestSessionId: null,
        youtubeVideoId: 'jNQXAC9IVRw',
        feature: 'summary',
        outputLanguage: 'en',
        provider: 'openai',
        model: 'm',
      },
      50,
    );
    expect(finish).toHaveBeenCalledWith('1', {
      status: 'succeeded',
      inputTokens: 100,
      outputTokens: 9,
      durationMs: expect.any(Number),
    });
  });

  it.each([
    [new AiBusyError('x'), 'busy'],
    [new Error('x'), 'provider_error'],
  ])('records a failed call (%s)', async (error, errorCode) => {
    generate.mockRejectedValueOnce(error);

    await expect(summary()).rejects.toThrow();
    expect(finish).toHaveBeenCalledWith(
      '1',
      expect.objectContaining({ status: 'failed', errorCode }),
    );
  });

  it('records an unusable answer as failed', async () => {
    generate.mockResolvedValueOnce('not json');

    await expect(summary()).rejects.toThrow(BadGatewayException);
    expect(finish).toHaveBeenCalledWith(
      '1',
      expect.objectContaining({ status: 'failed', errorCode: 'bad_answer' }),
    );
  });

  it('does not call the provider once the limit is reached', async () => {
    reserve.mockResolvedValueOnce(null);

    await expect(summary()).rejects.toThrow(HttpException);
    expect(generate).not.toHaveBeenCalled();
    expect(finish).not.toHaveBeenCalled();
  });

  it('does not call the provider if the call cannot be recorded', async () => {
    reserve.mockRejectedValueOnce(new Error('no table'));

    await expect(summary()).rejects.toThrow(BadGatewayException);
    expect(generate).not.toHaveBeenCalled();
  });

  it('records nothing without a key', async () => {
    service = newService({ configured: false });

    await expect(summary()).rejects.toThrow(ServiceUnavailableException);
    expect(reserve).not.toHaveBeenCalled();
    expect(generate).not.toHaveBeenCalled();
  });

  it('keeps the answer if the record cannot be updated', async () => {
    finish.mockRejectedValueOnce(new Error('db down'));

    await expect(summary()).resolves.toBeDefined();
  });

  describe('plans and limits', () => {
    it('gives a guest the summary with the guest limit, counted per guest session', async () => {
      await service.create({ url: 'jNQXAC9IVRw', type: 'summary' }, undefined, GUEST);

      expect(currentPlan).not.toHaveBeenCalled();
      expect(touch).toHaveBeenCalledWith(GUEST);
      expect(reserve).toHaveBeenCalledWith(
        expect.objectContaining({ userId: null, guestSessionId: 'g1', feature: 'summary' }),
        10,
      );
    });

    it('refuses a guest request with no guest session, before any work', async () => {
      await expect(
        service.create({ url: 'jNQXAC9IVRw', type: 'summary' }),
      ).rejects.toThrow(BadRequestException);
      await expect(
        service.create({ url: 'jNQXAC9IVRw', type: 'summary' }, undefined, 'short'),
      ).rejects.toThrow(BadRequestException);
      expect(getTranscript).not.toHaveBeenCalled();
      expect(reserve).not.toHaveBeenCalled();
    });

    it('counts a signed-in user against the account, not the guest token', async () => {
      await service.create({ url: 'jNQXAC9IVRw', type: 'summary' }, '7', GUEST);

      expect(touch).not.toHaveBeenCalled();
      expect(reserve).toHaveBeenCalledWith(
        expect.objectContaining({ userId: '7', guestSessionId: null }),
        50,
      );
    });

    it('gives a Free user the summary with the Free limit', async () => {
      currentPlan.mockResolvedValueOnce('free');

      await summary();

      expect(reserve).toHaveBeenCalledWith(
        expect.objectContaining({ userId: '7' }),
        10,
      );
    });

    it.each([
      ['key_insights', undefined],
      ['structured_notes', undefined],
      ['clean_transcript', undefined],
    ])('refuses %s to a Free user before any work', async (type, language) => {
      currentPlan.mockResolvedValue('free');

      await expect(
        service.create({ url: 'jNQXAC9IVRw', type, language }, '7'),
      ).rejects.toThrow(ForbiddenException);
      expect(reserve).not.toHaveBeenCalled();
      expect(generate).not.toHaveBeenCalled();
    });

    it('lets a Free user have the summary in Burmese', async () => {
      currentPlan.mockResolvedValue('free');

      await expect(summary('my', '7')).resolves.toMatchObject({ language: 'my' });
      expect(reserve).toHaveBeenCalledWith(
        expect.objectContaining({ feature: 'summary', outputLanguage: 'my' }),
        10,
      );
    });

    it.each([['key_insights', undefined]])('refuses %s to a guest', async (type, language) => {
      await expect(
        service.create({ url: 'jNQXAC9IVRw', type, language }, undefined, GUEST),
      ).rejects.toThrow(ForbiddenException);
      expect(reserve).not.toHaveBeenCalled();
    });

    it('lets Pro use every feature with the Pro limit', async () => {
      // The stub answer is not a valid key-insights answer; only the gate is checked here.
      await feature('key_insights', '7').catch(() => undefined);
      await summary('my', '7');

      expect(reserve).toHaveBeenCalledTimes(2);
      expect(reserve).toHaveBeenNthCalledWith(
        1,
        expect.objectContaining({ feature: 'key_insights' }),
        50,
      );
    });

    it('refuses a user whose account no longer exists', async () => {
      currentPlan.mockResolvedValueOnce(null);

      await expect(summary()).rejects.toThrow(UnauthorizedException);
      expect(reserve).not.toHaveBeenCalled();
    });
  });

  const longVideo = (parts: number) =>
    getTranscript.mockResolvedValue({
      videoId: 'jNQXAC9IVRw',
      language: 'en',
      segments: Array.from({ length: parts }, (_, n) => ({
        startMs: n * 1000,
        endMs: n * 1000 + 1,
        text: 'a'.repeat(PART_CHARS - 1) + '.',
      })),
    });
  const clean = (language?: string) =>
    service.create(
      {
        url: 'jNQXAC9IVRw',
        type: 'clean_transcript',
        language,
      },
      '7',
    );
  const cleaned = (seconds: number) =>
    JSON.stringify({
      paragraphs: [{ text: 'a'.repeat(PART_CHARS), seconds }],
    });

  it('counts a long clean transcript as one request', async () => {
    longVideo(2);
    generate
      .mockResolvedValueOnce(cleaned(0))
      .mockResolvedValueOnce(cleaned(1));

    await clean();

    expect(generate).toHaveBeenCalledTimes(2);
    expect(reserve).toHaveBeenCalledOnce();
    expect(finish).toHaveBeenCalledOnce();
    expect(finish).toHaveBeenCalledWith(
      '1',
      expect.objectContaining({ status: 'succeeded' }),
    );
  });

  it('marks the whole clean transcript failed when one part fails', async () => {
    longVideo(2);
    generate.mockResolvedValueOnce(cleaned(0)).mockResolvedValueOnce('oops');

    await expect(clean()).rejects.toThrow(BadGatewayException);
    expect(reserve).toHaveBeenCalledOnce();
    expect(finish).toHaveBeenCalledOnce();
    expect(finish).toHaveBeenCalledWith(
      '1',
      expect.objectContaining({ status: 'failed', errorCode: 'bad_answer' }),
    );
  });

  it.each([
    ['another language', 1, 'my'],
    ['a video that is too long', MAX_CLEAN_PARTS + 1, undefined],
  ])(
    'refuses to clean %s without calling the AI',
    async (_n, parts, language) => {
      longVideo(parts);

      await expect(clean(language)).rejects.toThrow(BadRequestException);
      expect(generate).not.toHaveBeenCalled();
    },
  );
});
