import OpenAI from 'openai';
import {
  AiBusyError,
  AiNotConfiguredError,
  AiOutputError,
} from './functions/generate-json.js';
import {
  type AiSettings,
  aiTarget,
  createOpenAiGenerator,
  DEFAULT_MODEL,
} from './openai-generator.js';

const prompt = { system: 's', user: 'u', schema: { type: 'object' } };

describe('createOpenAiGenerator', () => {
  const create = vi.fn();
  const createClient = vi.fn(
    () => ({ chat: { completions: { create } } }) as unknown as OpenAI,
  );
  const generator = (settings: AiSettings = { apiKey: 'k' }) =>
    createOpenAiGenerator(settings, createClient);
  const answer = (finish_reason: string, message: object = {}) =>
    create.mockResolvedValue({ choices: [{ finish_reason, message }] });

  beforeEach(() => {
    create.mockReset();
    createClient.mockClear();
  });

  it('asks for JSON in the given shape and returns the text', async () => {
    answer('stop', { content: '{"a":1}' });

    expect(await generator()(prompt)).toBe('{"a":1}');
    expect(create).toHaveBeenCalledWith({
      model: DEFAULT_MODEL,
      messages: [
        { role: 'system', content: 's' },
        { role: 'user', content: 'u' },
      ],
      response_format: {
        type: 'json_schema',
        json_schema: { name: 'answer', strict: true, schema: prompt.schema },
      },
    });
  });

  it('reports the tokens used, even for an unusable answer', async () => {
    create.mockResolvedValue({
      choices: [{ finish_reason: 'length', message: {} }],
      usage: { prompt_tokens: 12, completion_tokens: 3 },
    });
    const onUsage = vi.fn();

    await expect(generator()({ ...prompt, onUsage })).rejects.toThrow(
      AiOutputError,
    );
    expect(onUsage).toHaveBeenCalledWith({ inputTokens: 12, outputTokens: 3 });
  });

  it('names the provider and model in use', () => {
    expect(aiTarget({ apiKey: 'k' })).toEqual({
      configured: true,
      provider: 'openai',
      model: DEFAULT_MODEL,
    });
    expect(
      aiTarget({ model: 'other', baseUrl: 'https://ai.example/v1' }),
    ).toEqual({ configured: false, provider: 'ai.example', model: 'other' });
  });

  it('can use another provider that only supports JSON mode', async () => {
    answer('stop', { content: '{}' });

    await generator({
      apiKey: 'k',
      model: 'other-model',
      baseUrl: 'https://ai.example',
      jsonMode: 'object',
    })(prompt);

    expect(createClient).toHaveBeenCalledWith({
      apiKey: 'k',
      baseURL: 'https://ai.example',
    });
    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({
        model: 'other-model',
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content: 's\nFollow this JSON Schema: {"type":"object"}',
          },
          { role: 'user', content: 'u' },
        ],
      }),
    );
  });

  it('rejects an unknown JSON mode at startup', () => {
    expect(() => generator({ jsonMode: 'xml' })).toThrow('AI_JSON_MODE');
  });

  it('does not call anyone without a key', async () => {
    await expect(generator({})(prompt)).rejects.toThrow(AiNotConfiguredError);
    expect(createClient).not.toHaveBeenCalled();
  });

  it.each([
    ['length', {}],
    ['content_filter', {}],
    ['stop', { refusal: 'No.' }],
  ])('rejects an unusable answer (%s %j)', async (reason, message) => {
    answer(reason, message);

    await expect(generator()(prompt)).rejects.toThrow(AiOutputError);
  });

  const apiError = (status: number, type?: string) =>
    OpenAI.APIError.generate(
      status,
      { error: { type, code: 'credit_balance_exhausted', message: 'x' } },
      undefined,
      new Headers(),
    );

  it.each([
    [apiError(401), AiNotConfiguredError],
    [apiError(402), AiNotConfiguredError],
    [apiError(429, 'insufficient_quota'), AiNotConfiguredError],
    [apiError(429), AiBusyError],
  ])('translates the provider error %s', async (error, expected) => {
    create.mockRejectedValue(error);

    await expect(generator()(prompt)).rejects.toThrow(expected);
  });
});
