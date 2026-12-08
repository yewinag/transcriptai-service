// Only callers holding the shared secret (our frontend's server) may use the
// API. The key must never be sent to a browser.
import { createHash, timingSafeEqual } from 'node:crypto';
import {
  CanActivate,
  ExecutionContext,
  SetMetadata,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';

export const API_KEY_HEADER = 'x-api-key';
const MIN_KEY_LENGTH = 32;
const IS_PUBLIC = 'isPublic';

/** Marks a route that needs no key. */
export const Public = () => SetMetadata(IS_PUBLIC, true);

const digest = (value: string) => createHash('sha256').update(value).digest();

export class ApiKeyGuard implements CanActivate {
  private readonly expected: Buffer;

  constructor(
    apiKey: string | undefined,
    private readonly reflector: Reflector,
  ) {
    // Fail closed: never start with the API open by mistake.
    if (!apiKey || apiKey.length < MIN_KEY_LENGTH) {
      throw new Error(
        `API_KEY must be set to at least ${MIN_KEY_LENGTH} characters.`,
      );
    }
    this.expected = digest(apiKey);
  }

  canActivate(context: ExecutionContext): boolean {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const given = context.switchToHttp().getRequest<Request>().headers[
      API_KEY_HEADER
    ];
    // Digests have equal length, so the comparison takes constant time.
    if (
      typeof given !== 'string' ||
      !timingSafeEqual(digest(given), this.expected)
    ) {
      throw new UnauthorizedException('Missing or invalid API key.');
    }
    return true;
  }
}
