import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SignInForm } from './SignInForm';

vi.mock('../actions', () => ({ signInAction: vi.fn() }));

describe('SignInForm', () => {
  it('links to forgot password when given a place for it', () => {
    render(<SignInForm forgotHref="/forgot" />);
    expect(screen.getByRole('link', { name: 'Forgot password?' })).toHaveAttribute('href', '/forgot');
  });

  it('no forgot link by default', () => {
    render(<SignInForm />);
    expect(screen.queryByRole('link', { name: 'Forgot password?' })).toBeNull();
  });
});
