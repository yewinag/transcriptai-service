import type { JwtModuleOptions } from '@nestjs/jwt';

const MIN_SECRET_LENGTH = 32;
export const TOKEN_LIFETIME = '1d';

export function jwtOptions(secret: string | undefined): JwtModuleOptions {
  // Fail closed: a guessable secret would let anyone forge a login.
  if (!secret || secret.length < MIN_SECRET_LENGTH) {
    throw new Error(
      `JWT_SECRET must be set to at least ${MIN_SECRET_LENGTH} characters.`,
    );
  }
  return {
    secret,
    signOptions: { algorithm: 'HS256', expiresIn: TOKEN_LIFETIME },
    verifyOptions: { algorithms: ['HS256'] },
  };
}
