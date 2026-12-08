import { BadRequestException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { DESCRIPTION_MAX, TITLE_MAX, parseFeedback } from './parse-feedback.js';

const valid = {
  page: 'contact',
  rating: 4,
  title: '  Easy to use  ',
  description: '  Clear transcripts.  ',
};

describe('parseFeedback', () => {
  it('returns trimmed values for a contact page submission', () => {
    expect(parseFeedback(valid)).toEqual({
      page: 'contact',
      rating: 4,
      title: 'Easy to use',
      description: 'Clear transcripts.',
      youtubeVideoId: null,
    });
  });

  it('keeps a valid YouTube video id on the result page', () => {
    const parsed = parseFeedback({ ...valid, page: 'result', youtubeVideoId: 'dQw4w9WgXcQ' });
    expect(parsed.youtubeVideoId).toBe('dQw4w9WgXcQ');
  });

  it('drops the video id on the contact page', () => {
    const parsed = parseFeedback({ ...valid, youtubeVideoId: 'dQw4w9WgXcQ' });
    expect(parsed.youtubeVideoId).toBeNull();
  });

  it.each([
    ['not an object', 'text'],
    ['null body', null],
    ['an array', []],
  ])('rejects %s', (_label, body) => {
    expect(() => parseFeedback(body)).toThrow(BadRequestException);
  });

  it.each([
    ['unknown page', { ...valid, page: 'home' }],
    ['rating 0', { ...valid, rating: 0 }],
    ['rating 6', { ...valid, rating: 6 }],
    ['fractional rating', { ...valid, rating: 3.5 }],
    ['rating as text', { ...valid, rating: '4' }],
    ['blank title', { ...valid, title: '   ' }],
    ['missing title', { ...valid, title: undefined }],
    ['title too long', { ...valid, title: 'a'.repeat(TITLE_MAX + 1) }],
    ['blank description', { ...valid, description: '' }],
    ['description too long', { ...valid, description: 'a'.repeat(DESCRIPTION_MAX + 1) }],
    ['malformed video id', { ...valid, page: 'result', youtubeVideoId: 'too-short' }],
    ['non-string video id', { ...valid, page: 'result', youtubeVideoId: 12345678901 }],
  ])('rejects %s', (_label, body) => {
    expect(() => parseFeedback(body)).toThrow(BadRequestException);
  });

  it('accepts a title and description at exactly the limits, counting characters not bytes', () => {
    const parsed = parseFeedback({
      ...valid,
      title: 'ရ'.repeat(TITLE_MAX),
      description: '😀'.repeat(DESCRIPTION_MAX),
    });
    expect(parsed.title).toHaveLength(TITLE_MAX);
    expect(Array.from(parsed.description)).toHaveLength(DESCRIPTION_MAX);
  });
});
