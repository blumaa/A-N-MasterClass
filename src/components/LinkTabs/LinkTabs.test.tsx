import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { LinkTabs } from './LinkTabs';

const tabs = [
  { label: 'Meetups', href: '/events' },
  { label: 'Challenges', href: '/events/challenges' },
];

describe('LinkTabs', () => {
  it('lists the tabs as links in a named nav and marks the current one', () => {
    render(<LinkTabs label="Events" tabs={tabs} current="/events/challenges" />);
    const nav = screen.getByRole('navigation', { name: 'Events' });
    expect(within(nav).getAllByRole('link').map((l) => [l.textContent, l.getAttribute('href')])).toEqual([
      ['Meetups', '/events'],
      ['Challenges', '/events/challenges'],
    ]);
    expect(screen.getByRole('link', { name: 'Challenges' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Meetups' })).not.toHaveAttribute('aria-current');
  });

  it('one tab: no tab bar', () => {
    render(<LinkTabs label="Events" tabs={tabs.slice(0, 1)} current="/events" />);
    expect(screen.queryByRole('navigation')).toBeNull();
  });
});
