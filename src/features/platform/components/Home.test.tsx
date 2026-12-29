import type { ComponentProps } from 'react';
import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { Product, Space } from '@/lib/data/types';
import type { MyThings } from '../api/myThings';
import { Home, NEXT_DATES, type HomeDate } from './Home';

const space: Space = { id: 's', organizationId: 'org', slug: 'natasha', name: 'Natasha', status: 'live', locale: 'en', isTest: false, libraryOn: false, frontPageText: null };
const club = { id: 'c', slug: 'book', title: 'Book club', coverPath: null } as Product;
const none: MyThings = { spaces: [], products: { program: [], coaching: [], club: [] } };
const things: MyThings = { spaces: [{ space, address: 'https://natasha.example.test', logoPath: null }], products: { ...none.products, club: [{ product: club, space }] } };
const date: HomeDate = {
  key: 'm1',
  kind: 'club',
  title: 'Chapter 1',
  of: 'Book club',
  space: 'Natasha',
  startsAt: new Date('2030-01-07T18:00:00Z'),
  endsAt: new Date('2030-01-07T19:00:00Z'),
  timeZone: 'UTC',
  going: true,
  href: '/open/natasha?next=%2Fx',
};
const path = (slug: string) => `/p/${slug}`;
const show = (t: MyThings, dates: HomeDate[], extra: Partial<ComponentProps<typeof Home>> = {}) =>
  render(
    <Home
      things={t}
      dates={dates}
      viewerZone="Europe/Berlin"
      programs={[]}
      unread={{ messages: 1, updates: 0, messagesHref: '/messages', updatesHref: '/notifications' }}
      groups={[]}
      more={[]}
      communityHref="/community"
      memberPath={{ coaching: path, club: path }}
      imageSrc={(p) => p}
      {...extra}
    />,
  );

describe('Home', () => {
  it('lists dates in the viewer zone with RSVP state, products and spaces, all opening on the space', () => {
    show(things, [date]);
    const row = within(screen.getByRole('list', { name: 'Coming up' })).getByRole('listitem');
    expect(within(row).getByRole('link', { name: 'Chapter 1' })).toHaveAttribute('href', date.href);
    expect(row).toHaveTextContent(/7:00.PM/);
    expect(row).toHaveTextContent('Book club, Natasha · You are going');
    expect(screen.getByRole('link', { name: 'Book club' })).toHaveAttribute('href', '/open/natasha?next=%2Fp%2Fbook');
    expect(within(screen.getByRole('list', { name: 'My spaces' })).getByRole('link', { name: /Natasha/ })).toHaveAttribute('href', '/open/natasha?next=%2F');
  });

  it('unread counts open messages and updates; no date and no program say so', () => {
    show(things, []);
    expect(screen.getByRole('link', { name: '1 new message' })).toHaveAttribute('href', '/messages');
    expect(screen.getByRole('link', { name: '0 updates' })).toHaveAttribute('href', '/notifications');
    expect(screen.getByRole('heading', { name: 'No dates coming up' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Yours' })).toBeInTheDocument();
  });

  it('stops after the next dates and points at the calendar', () => {
    show(things, Array.from({ length: NEXT_DATES + 1 }, (_, i) => ({ ...date, key: `m${i}` })));
    expect(within(screen.getByRole('list', { name: 'Coming up' })).getAllByRole('link', { name: /Chapter 1/ })).toHaveLength(NEXT_DATES);
    expect(screen.getByRole('link', { name: 'See all in the calendar' })).toHaveAttribute('href', '/home/calendar');
  });

  it('programs with progress, private groups, and what is still open to join in my spaces', () => {
    const jam = { id: 'j', title: 'Jam', space: 'Natasha', coverSrc: null, completed: 2, total: 5, percent: 40, state: 'started', href: '/open/natasha?next=%2Fstep' } as const;
    const waltz = { id: 'w', kind: 'program', title: 'Waltz', subtitle: 'Natasha', coverSrc: null, price: '€49.00', owned: false, buyHref: '/b', pageHref: '/open/natasha?next=%2Fw' } as const;
    show(things, [], { programs: [jam], groups: [{ id: 'g', title: 'Readers', of: 'Book club', href: '/community/hub/channels/g' }], more: [waltz] });
    const now = within(screen.getByRole('list', { name: 'Now' }));
    expect(now.getByText('Natasha · 2 of 5 steps')).toBeInTheDocument();
    expect(now.getByRole('link', { name: 'Continue' })).toHaveAttribute('href', jam.href);
    expect(within(screen.getByRole('region', { name: 'Also yours' })).getByRole('link', { name: 'Book club' })).toBeInTheDocument();
    expect(within(screen.getByRole('region', { name: 'My groups' })).getByRole('link', { name: /Readers/ })).toHaveAttribute('href', '/community/hub/channels/g');
    expect(within(screen.getByRole('region', { name: 'More from your spaces' })).getByRole('link', { name: 'Waltz' })).toHaveAttribute('href', waltz.pageHref);
  });

  it('nothing yet: Discover and the community', () => {
    show(none, []);
    expect(screen.getByRole('link', { name: 'Go to Discover' })).toHaveAttribute('href', '/');
    expect(screen.getByRole('link', { name: 'Open the community' })).toHaveAttribute('href', '/community');
  });
});
