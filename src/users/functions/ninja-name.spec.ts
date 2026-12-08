import { MAX_NAME } from './display-name.js';
import { FIRST, LAST, randomNinjaName } from './ninja-name.js';

describe('randomNinjaName', () => {
  it('makes a slug from one word of each list', () => {
    expect(randomNinjaName(() => 0)).toBe('shadow-fox');
    expect(randomNinjaName((max) => max - 1)).toBe('golden-hawk');
  });

  it('never makes a name too long to save', () => {
    const longest = (words: string[]) =>
      Math.max(...words.map((word) => word.length));

    expect(longest(FIRST) + 1 + longest(LAST)).toBeLessThanOrEqual(MAX_NAME);
  });
});
