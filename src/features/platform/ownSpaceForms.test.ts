import { describe, expect, it } from 'vitest';
import { formOf } from '@/lib/forms/formOf';
import { parseOwnSpaceCommand } from './ownSpaceForms';

describe('parseOwnSpaceCommand', () => {
  it('reads a new space; the short name comes from the name', () => {
    expect(parseOwnSpaceCommand(formOf({ op: 'create', name: 'Banjo Club', slug: '' }))).toEqual({
      ok: true,
      command: { op: 'create', name: 'Banjo Club', slug: 'banjo-club' },
    });
  });

  it('opens or hides, never back to a draft', () => {
    expect(parseOwnSpaceCommand(formOf({ op: 'setStatus', slug: 'banjo', status: 'archived' })).ok).toBe(true);
    expect(parseOwnSpaceCommand(formOf({ op: 'setStatus', slug: 'banjo', status: 'draft' })).ok).toBe(false);
  });
});
