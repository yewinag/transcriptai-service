import { BadRequestException } from '@nestjs/common';

export const MAX_NAME = 50; // users.name

/** Reads `name` from an untrusted request body. Any language is allowed. */
export function parseName(body: unknown): string {
  const value = (body as { name?: unknown } | null | undefined)?.name;
  const name = typeof value === 'string' ? value.trim() : '';
  // Spread counts characters as MySQL does, so an emoji counts once.
  if (!name || [...name].length > MAX_NAME || /\p{Cc}/u.test(name)) {
    throw new BadRequestException(`Name must be 1 to ${MAX_NAME} characters.`);
  }
  return name;
}
