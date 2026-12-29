// Signed links in outgoing email: they work without sign-in, so only links this server made count.
// `base64url(payload).base64url(HMAC-SHA256(purpose:payload))`. Purpose is signed: no reuse elsewhere.
import { createHmac, timingSafeEqual } from 'node:crypto';

const sign = (payload: string, purpose: string, secret: string) =>
  createHmac('sha256', secret).update(`${purpose}:${payload}`).digest();

export const signToken = (payload: string, purpose: string, secret: string): string =>
  `${Buffer.from(payload).toString('base64url')}.${sign(payload, purpose, secret).toString('base64url')}`;

/** The payload, or null when malformed, changed, or made for another purpose. */
export function readToken(token: string, purpose: string, secret: string): string | null {
  const [encoded, signature, ...rest] = token.split('.');
  if (!encoded || !signature || rest.length > 0) return null;
  const payload = Buffer.from(encoded, 'base64url').toString('utf8');
  const given = Buffer.from(signature, 'base64url');
  const expected = sign(payload, purpose, secret);
  return given.length === expected.length && timingSafeEqual(given, expected) ? payload : null;
}
