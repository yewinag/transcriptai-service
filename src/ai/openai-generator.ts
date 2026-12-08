// The AI service: any provider with an OpenAI-compatible Chat Completions API
// (OpenAI, DeepSeek). Which one is chosen in .env.
import OpenAI from 'openai';
import {
  AiBusyError,
  AiNotConfiguredError,
  AiOutputError,
  type TextGenerator,
} from './functions/generate-json.js';

export const DEFAULT_MODEL = 'gpt-6-luna';

// `schema`: the provider enforces the answer's shape (OpenAI).
// `object`: it only promises JSON, so the shape goes in the prompt (DeepSeek).
const JSON_MODES = ['schema', 'object'];

export interface AiSettings {
  apiKey?: string;
  model?: string;
  baseUrl?: string;
  jsonMode?: string;
}

/** Who is called, for the usage record. */
export function aiTarget({ apiKey, model, baseUrl }: AiSettings) {
  return {
    configured: Boolean(apiKey),
    provider: baseUrl ? new URL(baseUrl).hostname : 'openai',
    model: model || DEFAULT_MODEL,
  };
}

export function createOpenAiGenerator(
  { apiKey, model, baseUrl, jsonMode }: AiSettings,
  createClient = (options: { apiKey: string; baseURL?: string }) =>
    // No automatic retries: one recorded call is one request.
    new OpenAI({ ...options, maxRetries: 0 }),
): TextGenerator {
  const mode = jsonMode || 'schema';
  if (!JSON_MODES.includes(mode)) {
    throw new Error(`AI_JSON_MODE must be one of: ${JSON_MODES.join(', ')}.`);
  }
  // Created on first use, so the app starts without a key.
  let client: OpenAI | undefined;

  return async ({ system, user, schema, onUsage }) => {
    if (!apiKey) throw new AiNotConfiguredError('AI_API_KEY is not set.');
    client ??= createClient({ apiKey, baseURL: baseUrl || undefined });

    const instructions =
      mode === 'schema'
        ? system
        : `${system}\nFollow this JSON Schema: ${JSON.stringify(schema)}`;
    const completion = await client.chat.completions
      .create({
        model: model || DEFAULT_MODEL,
        messages: [
          { role: 'system', content: instructions },
          { role: 'user', content: user },
        ],
        response_format:
          mode === 'schema'
            ? {
                type: 'json_schema',
                json_schema: { name: 'answer', strict: true, schema },
              }
            : { type: 'json_object' },
      })
      .catch((error: unknown) => {
        throw toAiError(error);
      });

    if (completion.usage) {
      onUsage?.({
        inputTokens: completion.usage.prompt_tokens,
        outputTokens: completion.usage.completion_tokens,
      });
    }
    const choice = completion.choices[0];
    if (choice?.message.refusal || choice?.finish_reason === 'content_filter') {
      throw new AiOutputError('The AI declined to process this video.');
    }
    if (choice?.finish_reason !== 'stop') {
      throw new AiOutputError('The AI answer is cut off.');
    }
    return choice.message.content ?? '';
  };
}

// So that nothing outside this file depends on the provider's library.
function toAiError(error: unknown): unknown {
  if (!(error instanceof OpenAI.APIError)) return error;
  const options = { cause: error };
  // Wrong key, no access, unknown model, or no credit left.
  if (
    [401, 402, 403, 404].includes(error.status as number) ||
    // OpenAI answers 429 for this too, with varying codes.
    error.type === 'insufficient_quota'
  ) {
    return new AiNotConfiguredError(error.message, options);
  }
  if (error.status === 429) return new AiBusyError(error.message, options);
  return error;
}
