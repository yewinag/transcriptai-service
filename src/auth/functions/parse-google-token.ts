export function parseGoogleToken(body: unknown): string {
  if (typeof body !== 'object' || body === null) {
    throw new Error('Request body must be an object');
  }

  const { idToken } = body as Record<string, unknown>;

  if (typeof idToken !== 'string' || !idToken.trim()) {
    throw new Error('idToken must be a non-empty string');
  }

  return idToken;
}
