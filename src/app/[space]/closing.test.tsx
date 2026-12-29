import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ClosedSite } from './ClosedSite';
import { ClosingNotice } from './ClosingNotice';

const accessUntil = new Date('2027-03-27T10:00:00Z');
const closed = { name: 'Old-Time Fiddle', accessUntil, now: new Date('2027-01-01T10:00:00Z'), email: null, member: false };

describe('a closed organization (G50)', () => {
  it('visitor: it has closed, members sign in', () => {
    render(<ClosedSite {...closed} />);
    expect(screen.getByRole('heading', { name: 'Old-Time Fiddle has closed' })).toBeInTheDocument();
    expect(screen.getByText(/until March 27, 2027/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/login');
  });

  it('signed in, no member here: says with which login', () => {
    render(<ClosedSite {...closed} email="kim@example.test" />);
    expect(screen.getByText(/kim@example.test.*not a member/)).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Sign in' })).toBeNull();
  });

  it('after the end date: only a member’s own data is left', () => {
    const { rerender } = render(<ClosedSite {...closed} now={accessUntil} email="kim@example.test" member />);
    expect(screen.getByRole('link', { name: 'Get a copy of your data' })).toHaveAttribute('href', '/settings/account');
    rerender(<ClosedSite {...closed} now={accessUntil} />);
    expect(screen.queryByRole('link')).toBeNull();
  });

  it('member: a notice with the end date', () => {
    render(<ClosingNotice name="Old-Time Fiddle" accessUntil={accessUntil} />);
    expect(screen.getByRole('status')).toHaveTextContent('until March 27, 2027');
  });
});
