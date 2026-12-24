import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { PlatformHeader } from './PlatformHeader';

vi.mock('@/features/auth/actions', () => ({ signOutAction: vi.fn() }));

describe('PlatformHeader', () => {
  it('brand goes to Discover Kinbaku', () => {
    render(<PlatformHeader account={null} />);
    expect(screen.getByRole('link', { name: 'Discover Kinbaku' })).toHaveAttribute('href', '/');
  });

  it('links the free Discover Kinbaku community (G29)', () => {
    render(<PlatformHeader account={null} />);
    expect(screen.getByRole('link', { name: 'Community' })).toHaveAttribute('href', '/community');
  });

  it('platform role: who, role, change password, sign out', () => {
    render(<PlatformHeader account={{ email: 'ada@example.com', roleLabel: 'Super admin' }} />);
    fireEvent.click(screen.getByRole('button', { name: 'Account: ada@example.com' }));
    const panel = screen.getByRole('dialog', { name: 'Account' });
    expect(within(panel).getByText('Super admin')).toBeInTheDocument();
    expect(within(panel).getByRole('link', { name: 'Change password' })).toHaveAttribute('href', '/admin/password');
    expect(within(panel).getByRole('button', { name: 'Sign out' })).toBeInTheDocument();
  });

  it('buyer: My activity (G33) and sign out', () => {
    render(<PlatformHeader account={{ email: 'bo@example.com', roleLabel: null }} />);
    fireEvent.click(screen.getByRole('button', { name: 'Account: bo@example.com' }));
    const panel = screen.getByRole('dialog', { name: 'Account' });
    expect(within(panel).getByRole('link', { name: 'My activity' })).toHaveAttribute('href', '/activity');
    expect(within(panel).queryByRole('link', { name: 'Change password' })).toBeNull();
    expect(within(panel).getByRole('button', { name: 'Sign out' })).toBeInTheDocument();
  });

  it('signed out: join free (G29) and sign in', () => {
    render(<PlatformHeader account={null} />);
    expect(screen.getByRole('link', { name: 'Join free' })).toHaveAttribute('href', '/join');
    expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/login');
  });
});
