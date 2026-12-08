import type Anthropic from '@anthropic-ai/sdk';
import { CLAUDE_MODEL, createClaudeGenerator } from './claude-generator.js';
import { AiOutputError } from './functions/generate-json.js';

const prompt = { system: 's', user: 'u', schema: { type: 'object' } };

describe('createClaudeGenerator', () => {
  const stream = vi.fn();
  const generate = createClaudeGenerator(
    () => ({ beta: { messages: { stream } } }) as unknown as Anthropic,
  );
  const answer = (stop_reason: string, content: unknown[] = []) =>
    stream.mockReturnValue({
      finalMessage: async () => ({ stop_reason, content }),
    });

  beforeEach(() => {
    stream.mockReset();
  });

  it('asks for JSON in the given shape and returns the text', async () => {
    answer('end_turn', [
      { type: 'thinking', thinking: '' },
      { type: 'text', text: '{"a":1}' },
    ]);

    expect(await generate(prompt)).toBe('{"a":1}');
    expect(stream).toHaveBeenCalledWith(
      expect.objectContaining({
        model: CLAUDE_MODEL,
        system: 's',
        messages: [{ role: 'user', content: 'u' }],
        output_config: expect.objectContaining({
          format: { type: 'json_schema', schema: prompt.schema },
        }),
      }),
    );
  });

  it.each(['refusal', 'max_tokens'])('rejects a %s stop', async (reason) => {
    answer(reason);

    await expect(generate(prompt)).rejects.toThrow(AiOutputError);
  });
});
