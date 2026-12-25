import { render, screen, within } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { SectionTabs } from './SectionTabs';

let path = '/studio/clubs/c1';
vi.mock('next/navigation', () => ({ usePathname: () => path }));

const TABS = [
  { href: '/studio/clubs/c1', label: 'Meetings' },
  { href: '/studio/clubs/c1/members', label: 'Members' },
];

it.each([
  ['/studio/clubs/c1', 'Meetings'],
  ['/studio/clubs/c1/members', 'Members'],
])('%s marks %s as current', (at, label) => {
  path = at;
  render(<SectionTabs label="Club" tabs={TABS} />);
  const links = within(screen.getByRole('navigation', { name: 'Club' })).getAllByRole('link');
  expect(links.filter((l) => l.getAttribute('aria-current') === 'page').map((l) => l.textContent)).toEqual([label]);
});
