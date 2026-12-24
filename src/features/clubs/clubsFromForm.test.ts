import { describe, expect, it } from 'vitest';
import { clubCommandFromForm, membershipFromForm } from './clubsFromForm';

const parse = (fields: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(fields)) f.set(k, v);
  return clubCommandFromForm(f);
};

describe('clubCommandFromForm', () => {
  it('reads every club command', () => {
    expect(parse({ op: 'createClub', title: 'Book Club', slug: '' })).toEqual({ ok: true, command: { op: 'createClub', title: 'Book Club', slug: 'book-club' } });
    expect(parse({ op: 'updateProduct', productId: 'c', title: 'T', subtitle: '', status: 'published' })).toEqual({
      ok: true,
      command: { op: 'updateProduct', productId: 'c', patch: { title: 'T', subtitle: null, status: 'published' } },
    });
    expect(parse({ op: 'deleteClub', productId: 'c' })).toEqual({ ok: true, command: { op: 'deleteClub', productId: 'c' } });
    expect(parse({ op: 'removeMember', productId: 'c', profileId: 'p' })).toEqual({ ok: true, command: { op: 'removeMember', productId: 'c', profileId: 'p' } });
  });

  it('refuses an unknown op and a missing id', () => {
    expect(parse({ op: 'nope' })).toMatchObject({ ok: false });
    expect(parse({ op: 'deleteClub' })).toMatchObject({ ok: false });
  });

  it('reads join and leave', () => {
    const read = (fields: Record<string, string>) => {
      const form = new FormData();
      for (const [k, v] of Object.entries(fields)) form.set(k, v);
      return membershipFromForm(form);
    };
    expect(read({ op: 'join', clubId: 'c' })).toEqual({ ok: true, command: { op: 'join', clubId: 'c' } });
    expect(read({ op: 'leave', clubId: 'c' })).toEqual({ ok: true, command: { op: 'leave', clubId: 'c' } });
    expect(read({ op: 'join' })).toMatchObject({ ok: false });
  });
});
