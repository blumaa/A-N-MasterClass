import { describe, expect, it } from 'vitest';
import { parseMailbox } from './mailboxForms';

const read = (fields: Record<string, string>) => {
  const form = new FormData();
  for (const [k, v] of Object.entries({ address: 'team@example.com', host: 'smtp.gmail.com', port: '465', password: '', ...fields })) form.set(k, v);
  return parseMailbox(form);
};

describe('parseMailbox', () => {
  it('reads a mailbox; a Gmail app password loses its spaces; blank = keep', () => {
    expect(read({ address: ' Team@Example.com ', host: 'SMTP.gmail.com', password: 'abcd efgh' })).toEqual({
      ok: true,
      value: { address: 'team@example.com', host: 'smtp.gmail.com', port: 465, password: 'abcdefgh' },
    });
    expect(read({})).toMatchObject({ value: { password: null } });
  });

  it.each<Record<string, string>>([{ address: 'nope' }, { host: 'localhost' }, { host: '10.0.0.1' }, { host: 'https://mail.example.com' }, { port: '25' }])('refuses %o', (bad) => {
    expect(read(bad).ok).toBe(false);
  });
});
