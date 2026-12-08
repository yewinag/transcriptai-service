// Claude as the AI service. Credentials come from the environment
// (ANTHROPIC_API_KEY in .env, or an `ant auth login` profile).
import Anthropic from '@anthropic-ai/sdk';
import {
  AiOutputError,
  type TextGenerator,
} from './functions/generate-json.js';

export const CLAUDE_MODEL = 'claude-opus-5-5';
const MAX_TOKENS = 32_000;

export function createClaudeGenerator(
  createClient: () => Anthropic = () => new Anthropic(),
): TextGenerator {
  // Created on first use, so the app starts without credentials.
  let client: Anthropic | undefined;

  return async ({ system, user, schema }) => {
    client ??= createClient();
    // Streamed so that long videos do not hit an HTTP timeout.
    const message = await client.beta.messages
      .stream({
        model: CLAUDE_MODEL,
        max_tokens: MAX_TOKENS,
        // If a safety check declines, retry on Anthropic's fallback model.
        betas: ['server-side-fallback-2026-07-01'],
        fallbacks: 'default',
        output_config: {
          effort: 'medium',
          format: { type: 'json_schema', schema },
        },
        system,
        messages: [{ role: 'user', content: user }],
      })
      .finalMessage();

    if (message.stop_reason === 'refusal') {
      throw new AiOutputError('The AI declined to process this video.');
    }
    if (message.stop_reason !== 'end_turn') {
      throw new AiOutputError(`The AI answer is cut off.`);
    }
    return message.content
      .map((block) => (block.type === 'text' ? block.text : ''))
      .join('');
  };
}
