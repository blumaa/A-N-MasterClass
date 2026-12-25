import { render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { JoinForm } from './JoinForm';

vi.mock('../actions', () => ({ joinAction: vi.fn() }));

it('asks for an email and links to sign in', () => {
  const { container } = render(<JoinForm signInHref="/login?next=%2Fcommunity" next="/community" />);
  expect(container.querySelector('input[name=next]')).toHaveValue('/community');
  expect(screen.getByLabelText('Email')).toHaveAttribute('type', 'email');
  expect(screen.getByRole('button', { name: 'Join free' })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/login?next=%2Fcommunity');
});
