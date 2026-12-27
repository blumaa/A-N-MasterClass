import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ActionState } from '@/components/ActionForm/ActionForm';
import type { SentClubEmail } from '../api/emailClub';
import { ClubEmailForm } from './ClubEmailForm';
import { SentClubEmails } from './SentClubEmails';

const { action } = vi.hoisted(() => ({ action: vi.fn<(prev: ActionState, form: FormData) => Promise<ActionState>>() }));
vi.mock('../actions', () => ({ emailClubAction: action }));

const show = (over: Partial<Parameters<typeof ClubEmailForm>[0]> = {}) =>
  render(<ClubEmailForm clubId="c1" recipients={3} published ready {...over} />);
const box = (name: string) => screen.getByRole<HTMLInputElement>('textbox', { name: new RegExp(name) });
const write = () => {
  fireEvent.change(box('Subject'), { target: { value: 'New book' } });
  fireEvent.change(box('Message'), { target: { value: 'We read on.' } });
};
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const posted = () => Object.fromEntries(action.mock.calls[0]![1]);

beforeEach(() => action.mockReset());

describe('ClubEmailForm', () => {
  it('test goes to me and keeps the text', async () => {
    action.mockResolvedValue({ ok: true, message: 'Test sent to your email' });
    show();
    write();
    press('Send a test to me');
    expect(await screen.findByText('Test sent to your email')).toBeInTheDocument();
    expect(posted()).toEqual({ op: 'test', clubId: 'c1', subject: 'New book', body: 'We read on.' });
    expect(box('Message').value).toBe('We read on.');
  });

  it('send asks first, then empties the form', async () => {
    action.mockResolvedValue({ ok: true, message: 'Sent to 3 members' });
    show();
    write();
    press('Send to 3 members');
    expect(action).not.toHaveBeenCalled();
    fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Send' }));
    expect(await screen.findByText('Sent to 3 members')).toBeInTheDocument();
    expect(posted()).toMatchObject({ op: 'send', subject: 'New book' });
    await vi.waitFor(() => expect(box('Message').value).toBe(''));
  });

  it('refused: says why and keeps the text', async () => {
    action.mockResolvedValue({ message: 'No email could be sent. Try again later.' });
    show();
    write();
    press('Send to 3 members');
    fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Send' }));
    expect(await screen.findByText('No email could be sent. Try again later.')).toBeInTheDocument();
    expect(box('Message').value).toBe('We read on.');
  });

  it('empty: does not ask', () => {
    show();
    press('Send to 3 members');
    expect(screen.queryByRole('alertdialog')).toBeNull();
  });

  it('draft or nobody to write to: only the test', () => {
    show({ published: false, recipients: 1 });
    expect(screen.getByRole('button', { name: 'Send to 1 member' })).toBeDisabled();
    expect(screen.getByText('Publish the club to email its members.')).toBeInTheDocument();
  });

  it('email not set up: says so, no form', () => {
    show({ ready: false });
    expect(screen.getByText("No mailbox is connected yet. An admin connects one in the community's Studio, under Email.")).toBeInTheDocument();
    expect(screen.queryByRole('button')).toBeNull();
  });
});

describe('SentClubEmails', () => {
  const email = { id: 'e1', subject: 'New book', createdAt: new Date('2026-12-20T12:00:00Z'), by: 'Natasha', sent: 2, failed: 1 } as SentClubEmail;

  it('lists what went out; nothing before the first', () => {
    const { container } = render(<SentClubEmails emails={[]} locale="en" />);
    expect(container.querySelector('ul')).toBeNull();
    render(<SentClubEmails emails={[email, { ...email, id: 'e2', sent: null, failed: null }]} locale="en" />);
    expect(screen.getByText('12/20/2026 · Natasha · 2 sent, 1 not sent')).toBeInTheDocument();
    expect(screen.getByText('12/20/2026 · Natasha · Not finished')).toBeInTheDocument();
  });
});
