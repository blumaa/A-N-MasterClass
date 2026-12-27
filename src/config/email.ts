// Email config SSOT. Only module that reads GMAIL_USER, GMAIL_APP_PASSWORD (the platform's own mailbox:
// mail to the platform owner only) and UNSUBSCRIBE_SECRET (signs links in emails).
// Each organization's mailbox lives in the database (G49), not here.
import { cleanPassword, GOOGLE_HOST } from '@/lib/email/mailServers';

type Env = Record<string, string | undefined>;

export type PlatformMailbox = { address: string; password: string };

const MIN_SECRET = 32;
const read = (env: Env, key: string): string => env[key]?.trim() ?? '';

/** Null: both unset, the platform sends no email. */
export function readPlatformMailbox(env: Env): PlatformMailbox | null {
  const address = read(env, 'GMAIL_USER');
  const password = read(env, 'GMAIL_APP_PASSWORD');
  if (!address && !password) return null;
  if (!address || !password) throw new Error(`Platform mailbox is half configured; missing ${address ? 'GMAIL_APP_PASSWORD' : 'GMAIL_USER'}`);
  return { address, password: cleanPassword(GOOGLE_HOST, password) };
}

/** Null: unset, so no email that needs a "stop" link can go out. */
export function readLinkSecret(env: Env): string | null {
  const secret = read(env, 'UNSUBSCRIBE_SECRET');
  if (!secret) return null;
  if (secret.length < MIN_SECRET) throw new Error(`UNSUBSCRIBE_SECRET must be at least ${MIN_SECRET} characters (openssl rand -hex 32)`);
  return secret;
}

export const platformMailbox = (): PlatformMailbox | null => readPlatformMailbox(process.env);
export const linkSecret = (): string | null => readLinkSecret(process.env);
