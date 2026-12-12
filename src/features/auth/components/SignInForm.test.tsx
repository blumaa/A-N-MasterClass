import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SignInForm } from './SignInForm';

const actions = vi.hoisted(() => ({ signInAction: vi.fn() }));
vi.mock('../actions', () => actions);

describe('SignInForm', () => {
  it('links to forgot password when given a place for it', () => {
    render(<SignInForm forgotHref="/forgot" />);
    expect(screen.getByRole('link', { name: 'Forgot password?' })).toHaveAttribute('href', '/forgot');
  });

  it('no forgot link by default', () => {
    render(<SignInForm />);
    expect(screen.queryByRole('link', { name: 'Forgot password?' })).toBeNull();
  });

  it('sends the page to return to with the sign-in', async () => {
    actions.signInAction.mockResolvedValue({ message: 'That email and password do not match.' });
    const { container } = render(<SignInForm next="/studio" />);
    fireEvent.submit(container.querySelector('form')!);
    await waitFor(() => expect(actions.signInAction).toHaveBeenCalled());
    expect((actions.signInAction.mock.calls[0]?.[1] as FormData).get('next')).toBe('/studio');
  });
});
