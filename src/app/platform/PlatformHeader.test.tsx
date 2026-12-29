import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { PlatformHeader } from './PlatformHeader';

vi.mock('@/features/auth/actions', () => ({ signOutAction: vi.fn() }));

describe('PlatformHeader', () => {
  it('admin only: brand, who, role, change password, sign out; nothing of an organization', () => {
    render(<PlatformHeader account={{ email: 'ada@example.com', roleLabel: 'Platform admin' }} />);
    expect(screen.getAllByRole('link').map((a) => [a.textContent, a.getAttribute('href')])).toEqual([['alt-mond-isch', '/admin']]);
    fireEvent.click(screen.getByRole('button', { name: 'Account: ada@example.com' }));
    const panel = screen.getByRole('dialog', { name: 'Account' });
    expect(within(panel).getByText('Platform admin')).toBeInTheDocument();
    expect(within(panel).getByRole('link', { name: 'Change password' })).toHaveAttribute('href', '/admin/password');
    expect(within(panel).getByRole('button', { name: 'Sign out' })).toBeInTheDocument();
  });
});
