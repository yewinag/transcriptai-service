import { AiOutputError, generateJson } from './generate-json.js';

const input = {
  segments: [{ startMs: 1500, endMs: 2000, text: 'Hello.' }],
  outputLanguage: 'my',
};

const schema = { type: 'object' };

describe('generateJson', () => {
  it('sends a timestamped transcript and the output language', async () => {
    const generate = vi.fn().mockResolvedValue('{"ok":true}');

    const { data, startAt } = await generateJson(
      input,
      'Do it.',
      schema,
      generate,
    );

    expect(data).toEqual({ ok: true });
    expect(startAt(1)).toBe(1500);
    const [{ system, user, schema: sent }] = generate.mock.lastCall!;
    expect(sent).toBe(schema);
    expect(system).toContain('Do it.');
    expect(system).toContain('Burmese (language code "my")');
    expect(user).toContain('[1] Hello.');
  });

  it('accepts JSON inside a code fence', async () => {
    const { data } = await generateJson(
      input,
      '',
      schema,
      async () => '```json\n{"a":1}\n```',
    );

    expect(data).toEqual({ a: 1 });
  });

  it('rejects an answer that is not JSON', async () => {
    await expect(
      generateJson(input, '', schema, async () => 'Sure!'),
    ).rejects.toThrow(AiOutputError);
  });

  it('rejects a Burmese answer that drifts into another alphabet', async () => {
    const reply = (text: string) => async () => JSON.stringify({ text });

    await expect(
      generateJson(input, '', schema, reply('အရှုပ်длыг')),
    ).rejects.toThrow('another alphabet');
    await expect(
      generateJson(input, '', schema, reply('AI စာမေးပွဲ ၂၀၀။')),
    ).resolves.toBeDefined();
  });

  it('rejects an invented timestamp', async () => {
    const { startAt } = await generateJson(input, '', schema, async () => '{}');

    expect(() => startAt(999)).toThrow(AiOutputError);
  });

  it('does not call the AI for an empty transcript', async () => {
    const generate = vi.fn();

    await expect(
      generateJson({ ...input, segments: [] }, '', schema, generate),
    ).rejects.toThrow(AiOutputError);
    expect(generate).not.toHaveBeenCalled();
  });
});
