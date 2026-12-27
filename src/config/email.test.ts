import { describe, expect, it } from 'vitest';
import { readLinkSecret, readPlatformMailbox } from './email';

const box = { GMAIL_USER: 'mail@example.test', GMAIL_APP_PASSWORD: 'abcd efgh ijkl mnop' };

describe('platform mailbox', () => {
  it('unset or empty: none', () => {
    expect(readPlatformMailbox({})).toBeNull();
    expect(readPlatformMailbox({ GMAIL_USER: '', GMAIL_APP_PASSWORD: ' ' })).toBeNull();
  });

  it('set; spaces Google shows in the app password go. Needs no link secret', () => {
    expect(readPlatformMailbox(box)).toEqual({ address: 'mail@example.test', password: 'abcdefghijklmnop' });
  });

  it('half set: names what is missing', () => {
    expect(() => readPlatformMailbox({ GMAIL_USER: 'mail@example.test' })).toThrow('missing GMAIL_APP_PASSWORD');
    expect(() => readPlatformMailbox({ GMAIL_APP_PASSWORD: 'x' })).toThrow('missing GMAIL_USER');
  });
});

describe('secret that signs links in emails', () => {
  it('unset: none; short: refused; else as set', () => {
    expect(readLinkSecret({})).toBeNull();
    expect(() => readLinkSecret({ UNSUBSCRIBE_SECRET: 'short' })).toThrow('UNSUBSCRIBE_SECRET must be at least 32');
    expect(readLinkSecret({ UNSUBSCRIBE_SECRET: 'x'.repeat(32) })).toBe('x'.repeat(32));
  });
});
