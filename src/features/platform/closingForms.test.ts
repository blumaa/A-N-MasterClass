import { describe, expect, it } from 'vitest';
import { parseClosingCommand } from './closingForms';

const form = (fields: Record<string, string>) => {
  const data = new FormData();
  for (const [k, v] of Object.entries(fields)) data.set(k, v);
  return data;
};

describe('parseClosingCommand', () => {
  it.each(['closeOrganization', 'deleteOrganization'] as const)('%s needs the short name typed', (op) => {
    expect(parseClosingCommand(form({ op, slug: 'fiddle' }))).toEqual({ ok: false, message: 'Type fiddle to confirm.' });
    expect(parseClosingCommand(form({ op, slug: 'fiddle', confirm: 'other' })).ok).toBe(false);
    expect(parseClosingCommand(form({ op, slug: 'fiddle', confirm: ' Fiddle ' }))).toEqual({ ok: true, command: { op, slug: 'fiddle' } });
  });

  it('trying again needs no typing', () => {
    expect(parseClosingCommand(form({ op: 'continueClosing', slug: 'fiddle' }))).toMatchObject({ ok: true });
  });
});
