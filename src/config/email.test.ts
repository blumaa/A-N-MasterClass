import { describe, expect, it } from 'vitest';
import { readEmailConfig } from './email';

const SECRET = 'x'.repeat(32);
const full = { GMAIL_USER: 'mail@example.test', GMAIL_APP_PASSWORD: 'abcd efgh ijkl mnop', UNSUBSCRIBE_SECRET: SECRET };

describe('readEmailConfig', () => {
  it('all unset or empty: email off', () => {
    expect(readEmailConfig({})).toBeNull();
    expect(readEmailConfig({ GMAIL_USER: '', GMAIL_APP_PASSWORD: ' ', UNSUBSCRIBE_SECRET: '' })).toBeNull();
  });

  it('all set; spaces Google shows in the app password go', () => {
    expect(readEmailConfig(full)).toEqual({ user: 'mail@example.test', password: 'abcdefghijklmnop', secret: SECRET });
  });

  it('half set: names what is missing', () => {
    expect(() => readEmailConfig({ GMAIL_USER: 'mail@example.test' })).toThrow('GMAIL_APP_PASSWORD, UNSUBSCRIBE_SECRET');
  });

  it('short secret refused', () => {
    expect(() => readEmailConfig({ ...full, UNSUBSCRIBE_SECRET: 'short' })).toThrow('UNSUBSCRIBE_SECRET must be at least 32');
  });
});
