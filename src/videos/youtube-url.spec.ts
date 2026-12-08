import { extractVideoId } from './youtube-url.js';

describe('extractVideoId', () => {
  it.each([
    'jNQXAC9IVRw',
    '  jNQXAC9IVRw  ',
    'https://www.youtube.com/watch?v=jNQXAC9IVRw&t=10s',
    'https://m.youtube.com/watch?v=jNQXAC9IVRw',
    'https://youtu.be/jNQXAC9IVRw?si=abc',
    'https://www.youtube.com/shorts/jNQXAC9IVRw',
    'https://www.youtube.com/embed/jNQXAC9IVRw',
    'https://www.youtube.com/live/jNQXAC9IVRw',
  ])('reads the id from %s', (input) => {
    expect(extractVideoId(input)).toBe('jNQXAC9IVRw');
  });

  it.each([
    '',
    'hello',
    '--exec=rm',
    'https://example.com/watch?v=jNQXAC9IVRw',
    'https://notyoutube.com/watch?v=jNQXAC9IVRw',
    'https://www.youtube.com/watch?v=short',
    'https://www.youtube.com/@channel',
  ])('rejects %j', (input) => {
    expect(extractVideoId(input)).toBeNull();
  });
});
