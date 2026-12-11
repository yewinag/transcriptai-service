import { BadRequestException } from '@nestjs/common';
import { parseReviewRequest } from './parse-review.js';

describe('parseReviewRequest', () => {
  it('accepts a url and a yes or no answer', () => {
    expect(
      parseReviewRequest({
        url: 'https://youtu.be/jNQXAC9IVRw',
        correct: false,
      }),
    ).toEqual({ url: 'https://youtu.be/jNQXAC9IVRw', correct: false });
  });

  it.each([
    ['no body', null],
    ['a missing url', { correct: true }],
    ['a missing answer', { url: 'jNQXAC9IVRw' }],
    ['an answer that is not a boolean', { url: 'jNQXAC9IVRw', correct: 'no' }],
    ['a url that is not a string', { url: 5, correct: true }],
  ])('rejects %s', (_name, body) => {
    expect(() => parseReviewRequest(body)).toThrow(BadRequestException);
  });
});
