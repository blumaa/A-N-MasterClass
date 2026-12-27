import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { EmailFormState } from '../emailActions';
import { EmailForm } from './EmailForm';

vi.mock('../emailActions', () => ({}));

const send = (answer: EmailFormState, props: { next?: string; mailHref?: string } = {}) => {
  const action = vi.fn(async (_prev: EmailFormState, _form: FormData) => answer);
  render(<EmailForm action={action} submit="Join free" {...props} />);
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'ana@example.test' } });
  fireEvent.click(screen.getByRole('button', { name: 'Join free' }));
  return action;
};

describe('EmailForm', () => {
  it('sends the email and the page to return to', async () => {
    const action = send({ sent: 'We sent a link.' }, { next: '/clubs/x' });
    await screen.findByText('We sent a link.');
    expect(Object.fromEntries(action.mock.calls[0]![1])).toEqual({ email: 'ana@example.test', next: '/clubs/x' });
  });

  it('shows the answer in place of the form', async () => {
    send({ sent: 'We sent a link.' });
    expect(await screen.findByRole('heading', { name: 'Check your email' })).toBeInTheDocument();
    expect(screen.queryByLabelText('Email')).toBeNull();
    expect(screen.queryByRole('link')).toBeNull();
  });

  it('links to the sent email on sample data', async () => {
    send({ sent: 'We sent a link.' }, { mailHref: '/dev/mail' });
    expect(await screen.findByRole('link', { name: 'Read it here (sample data)' })).toHaveAttribute('href', '/dev/mail');
  });

  it('keeps the form when refused', async () => {
    send({ message: 'Joining opens soon.' });
    expect(await screen.findByRole('alert')).toHaveTextContent('Joining opens soon.');
    expect(screen.getByLabelText('Email')).toHaveValue('ana@example.test');
  });
});
