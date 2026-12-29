import { describe, expect, it } from 'vitest';
import { formOf } from '@/lib/forms/formOf';
import { FRONT_PAGE_TEXT_MAX, parseFrontPageCommand } from './frontPageForms';

describe('front page forms', () => {
  it('reads the text; blank = none; refuses a long one', () => {
    expect(parseFrontPageCommand(formOf({ op: 'setText', text: ' Rope for beginners ' }))).toEqual({ ok: true, command: { op: 'setText', text: 'Rope for beginners' } });
    expect(parseFrontPageCommand(formOf({ op: 'setText', text: ' ' }))).toEqual({ ok: true, command: { op: 'setText', text: null } });
    expect(parseFrontPageCommand(formOf({ op: 'setText', text: 'x'.repeat(FRONT_PAGE_TEXT_MAX + 1) }))).toMatchObject({ ok: false });
  });

  it('reads which product shows', () => {
    const form = { op: 'setProduct', productId: 'p1', on: 'false' };
    expect(parseFrontPageCommand(formOf(form))).toEqual({ ok: true, command: { op: 'setProduct', productId: 'p1', on: false } });
    expect(parseFrontPageCommand(formOf({ ...form, on: 'maybe' }))).toMatchObject({ ok: false });
  });
});
