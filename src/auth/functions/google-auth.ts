import { OAuth2Client } from 'google-auth-library';

interface GoogleTokenPayload {
  email: string;
  name: string;
  picture?: string;
}

export async function verifyGoogleToken(
  idToken: string,
  clientId: string,
): Promise<GoogleTokenPayload> {
  const client = new OAuth2Client(clientId);
  const ticket = await client.verifyIdToken({
    idToken,
    audience: clientId,
  });
  const payload = ticket.getPayload();

  if (!payload?.email || !payload?.name) {
    throw new Error('Invalid Google token: missing email or name');
  }

  return {
    email: payload.email,
    name: payload.name,
    picture: payload.picture,
  };
}
