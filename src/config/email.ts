// Email config SSOT (Gmail SMTP). Only module that reads GMAIL_USER, GMAIL_APP_PASSWORD
// and UNSUBSCRIBE_SECRET. All unset = email off (not an error).

type Env = Record<string, string | undefined>;

export type EmailConfig = { user: string; password: string; secret: string };

const KEYS = ['GMAIL_USER', 'GMAIL_APP_PASSWORD', 'UNSUBSCRIBE_SECRET'] as const;
const MIN_SECRET = 32;

export function readEmailConfig(env: Env): EmailConfig | null {
  const values = KEYS.map((k) => env[k]?.trim() ?? '');
  if (values.every((v) => v === '')) return null;
  const missing = KEYS.filter((_, i) => values[i] === '');
  if (missing.length > 0) throw new Error(`Email is half configured; missing ${missing.join(', ')}`);
  const [user, password, secret] = values as [string, string, string];
  if (secret.length < MIN_SECRET) throw new Error(`UNSUBSCRIBE_SECRET must be at least ${MIN_SECRET} characters (openssl rand -hex 32)`);
  // Google shows app passwords in groups of four; the spaces are not part of it.
  return { user, password: password.replace(/\s/g, ''), secret };
}

export const emailConfig = (): EmailConfig | null => readEmailConfig(process.env);
