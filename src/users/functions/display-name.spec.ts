import { parseName } from './display-name.js';

describe('parseName', () => {
  it.each([
    ['  Silent Fox  ', 'Silent Fox'],
    ['မင်းသူ', 'မင်းသူ'],
    ['😀'.repeat(50), '😀'.repeat(50)],
  ])('accepts %s', (name, expected) => {
    expect(parseName({ name })).toBe(expected);
  });

  it.each([
    undefined,
    {},
    { name: '   ' },
    { name: 7 },
    { name: 'a'.repeat(51) },
    { name: 'two\nlines' },
  ])('rejects %j', (body) => {
    expect(() => parseName(body)).toThrow('Name must be 1 to 50');
  });
});
