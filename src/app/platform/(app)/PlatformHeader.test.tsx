import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { PlatformHeader } from './PlatformHeader';

vi.mock('@/features/auth/actions', () => ({ signOutAction: vi.fn() }));

describe('PlatformHeader', () => {
  it('account menu: who, role, change password, sign out', () => {
    render(<PlatformHeader email="ada@example.com" roleLabel="Super admin" />);
    fireEvent.click(screen.getByRole('button', { name: 'Account: ada@example.com' }));
    const panel = screen.getByRole('dialog', { name: 'Account' });
    expect(within(panel).getByText('Super admin')).toBeInTheDocument();
    expect(within(panel).getByRole('link', { name: 'Change password' })).toHaveAttribute('href', '/password');
    expect(within(panel).getByRole('button', { name: 'Sign out' })).toBeInTheDocument();
  });
});
