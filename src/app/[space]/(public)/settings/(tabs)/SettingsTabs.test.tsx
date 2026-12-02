import { render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SettingsTabs } from './SettingsTabs';

vi.mock('next/navigation', () => ({ usePathname: () => '/settings/account' }));

describe('SettingsTabs', () => {
  it('lists the settings sections (G0 Kajabi member settings)', () => {
    render(<SettingsTabs />);
    const nav = screen.getByRole('navigation', { name: 'Settings' });
    expect(within(nav).getAllByRole('link').map((l) => [l.textContent, l.getAttribute('href')])).toEqual([
      ['Profile', '/settings/profile'],
      ['Account', '/settings/account'],
      ['Notifications', '/settings/notifications'],
      ['Billing', '/settings/billing'],
    ]);
  });

  it('marks the current section', () => {
    render(<SettingsTabs />);
    expect(screen.getByRole('link', { name: 'Account' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Profile' })).not.toHaveAttribute('aria-current');
  });
});
