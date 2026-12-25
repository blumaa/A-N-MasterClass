import { describe, expect, it } from 'vitest';
import { clubCommandFromForm, emailClubFromForm, membershipFromForm } from './clubsFromForm';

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

  it('reads email choices: only what is switched on', () => {
    const form = new FormData();
    form.set('op', 'emails');
    form.set('clubId', 'c');
    form.append('on', 'messages');
    expect(membershipFromForm(form)).toEqual({ ok: true, command: { op: 'emails', clubId: 'c', emailReminders: false, emailMessages: true } });
  });

  it('reads an email; refuses empty or too long', () => {
    const read = (subject: string, body: string) => {
      const form = new FormData();
      for (const [k, v] of Object.entries({ op: 'send', clubId: 'c', subject, body })) form.set(k, v);
      return emailClubFromForm(form);
    };
    expect(read(' Hi ', 'Two\n\nparts')).toEqual({ ok: true, command: { op: 'send', clubId: 'c', subject: 'Hi', body: 'Two\n\nparts' } });
    expect(read('', 'x')).toMatchObject({ ok: false });
    expect(read('Hi', '')).toEqual({ ok: false, message: 'Write something first.' });
    expect(read('x'.repeat(201), 'x')).toEqual({ ok: false, message: 'Subject: 200 characters at most.' });
    expect(read('Hi', 'x'.repeat(10_001))).toEqual({ ok: false, message: 'Message: 10,000 characters at most.' });
  });
});
