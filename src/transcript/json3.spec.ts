import { CaptionError, parseJson3 } from './json3.js';

const file = (events: unknown[]) => Buffer.from(JSON.stringify({ events }));
const event = (tStartMs: number, text: string, dDurationMs = 1000) => ({
  tStartMs,
  dDurationMs,
  segs: [{ utf8: text }],
});

describe('parseJson3', () => {
  it('keeps text exactly as received, in start order', () => {
    const { segments } = parseJson3(
      file([
        { tStartMs: 0, dDurationMs: 5 }, // no segs: not a segment
        event(2000, ' second\n'),
        event(1000, 'မြန်မာ'),
        event(3000, '\n'),
      ]),
    );

    expect(segments).toEqual([
      { startMs: 1000, endMs: 2000, text: 'မြန်မာ' },
      { startMs: 2000, endMs: 3000, text: ' second\n' },
      { startMs: 3000, endMs: 4000, text: '\n' },
    ]);
  });

  it('records a line break without a duration instead of storing it', () => {
    const result = parseJson3(
      file([event(0, 'Hi'), { tStartMs: 500, segs: [{ utf8: '\n' }] }]),
    );

    expect(result.segments).toHaveLength(1);
    expect(result.excluded).toEqual([{ position: 1, start_ms: 500 }]);
  });

  it.each([
    ['text without a duration', file([{ tStartMs: 0, segs: [{ utf8: 'a' }] }])],
    ['a negative start', file([event(-1, 'a')])],
    ['a fractional duration', file([event(0, 'a', 1.5)])],
    ['only blank text', file([event(0, ' ')])],
    ['no events list', Buffer.from('{}')],
    ['invalid JSON', Buffer.from('<html>')],
  ])('rejects %s', (_name, raw) => {
    expect(() => parseJson3(raw)).toThrow(CaptionError);
  });
});
