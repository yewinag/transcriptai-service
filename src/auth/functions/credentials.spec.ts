import { BadRequestException } from '@nestjs/common';
import { parseLogin, parseRegistration } from './credentials.js';

const valid = {
  email: '  Someone@Example.COM ',
  password: 'long enough',
  confirmPassword: 'long enough',
};

describe('parseRegistration', () => {
  it('trims and lower cases the email, and keeps the password as typed', () => {
    expect(parseRegistration(valid)).toEqual({
      email: 'someone@example.com',
      password: 'long enough',
    });
  });

  it.each([
    ['no body', undefined, 'Enter a valid email.'],
    ['a bad email', { ...valid, email: 'nope' }, 'Enter a valid email.'],
    ['a non-string email', { ...valid, email: ['a@b.co'] }, 'Enter a valid'],
    [
      'an email that is too long',
      { ...valid, email: `${'a'.repeat(250)}@x.com` },
      'Enter a valid email.',
    ],
    [
      'a short password',
      { ...valid, password: 'short', confirmPassword: 'short' },
      'Password must be 8 to 128',
    ],
    [
      'a long password',
      { ...valid, password: 'x'.repeat(129) },
      'Password must be 8 to 128',
    ],
    [
      'a different confirmation',
      { ...valid, confirmPassword: 'long enougH' },
      'Passwords do not match.',
    ],
  ])('rejects %s', (_name, body, message) => {
    expect(() => parseRegistration(body)).toThrow(BadRequestException);
    expect(() => parseRegistration(body)).toThrow(message);
  });
});

describe('parseLogin', () => {
  it('normalizes the email', () => {
    expect(parseLogin({ email: 'A@B.co', password: 'x' })).toEqual({
      email: 'a@b.co',
      password: 'x',
    });
  });

  it.each([
    {},
    { email: 'a@b.co' },
    { password: 'x' },
    { email: 'a@b.co', password: 'x'.repeat(129) },
  ])('rejects %j', (body) => {
    expect(() => parseLogin(body)).toThrow(BadRequestException);
  });
});
