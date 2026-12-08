// Checks what the caller sent. Bodies are untrusted, so every type is verified.
import { BadRequestException } from '@nestjs/common';

export const MIN_PASSWORD = 8;
export const MAX_PASSWORD = 128;
const MAX_EMAIL = 255; // users.email
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface Credentials {
  email: string;
  password: string;
}

const field = (body: unknown, name: string): string => {
  const value = (body as Record<string, unknown> | null | undefined)?.[name];
  return typeof value === 'string' ? value : '';
};

// One spelling per account (CHECK ck_users_email_normalized wants lower case).
const normalizeEmail = (email: string) => email.trim().toLowerCase();

export function parseRegistration(body: unknown): Credentials {
  const email = normalizeEmail(field(body, 'email'));
  const password = field(body, 'password');

  if (email.length > MAX_EMAIL || !EMAIL.test(email)) {
    throw new BadRequestException('Enter a valid email.');
  }
  if (password.length < MIN_PASSWORD || password.length > MAX_PASSWORD) {
    throw new BadRequestException(
      `Password must be ${MIN_PASSWORD} to ${MAX_PASSWORD} characters.`,
    );
  }
  if (field(body, 'confirmPassword') !== password) {
    throw new BadRequestException('Passwords do not match.');
  }
  return { email, password };
}

export function parseLogin(body: unknown): Credentials {
  const email = normalizeEmail(field(body, 'email'));
  const password = field(body, 'password');

  // No password rules here, only limits that keep hashing cheap.
  if (!email || !password) {
    throw new BadRequestException('Enter your email and password.');
  }
  if (email.length > MAX_EMAIL || password.length > MAX_PASSWORD) {
    throw new BadRequestException('Wrong email or password.');
  }
  return { email, password };
}
