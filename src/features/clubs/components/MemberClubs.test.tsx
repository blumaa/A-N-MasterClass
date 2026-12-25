import { render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ToastProvider } from '@/components/ui/mds';
import type { Product } from '@/lib/data/types';
import { ClubCards, ClubHead } from './MemberClubs';

vi.mock('../actions', () => ({ clubMembershipAction: vi.fn() }));

const club = { id: 'c1', slug: 'book-club', title: 'Book club', subtitle: 'One book a month', coverPath: null } as Product;

describe('ClubCards', () => {
  it('links clubs and marks joined ones', () => {
    render(<ClubCards clubs={[{ club, joined: true }, { club: { ...club, id: 'c2', title: 'Film club' }, joined: false }]} imageSrc={String} />);
    const [book, film] = within(screen.getByRole('list', { name: 'Clubs' })).getAllByRole('listitem');
    expect(within(book!).getByRole('link', { name: 'Book club' })).toHaveAttribute('href', '/clubs/book-club');
    expect(within(book!).getByText('Joined')).toBeInTheDocument();
    expect(within(film!).queryByText('Joined')).toBeNull();
  });
});

describe('ClubHead', () => {
  const head = (joined: boolean, signedIn: boolean, channelHref: string | null = null) =>
    render(
      <ToastProvider regionLabel="Notifications" dismissLabel="Dismiss">
        <ClubHead club={club} joined={joined} signedIn={signedIn} joinHref="/open-community?next=j" channelHref={channelHref} />
      </ToastProvider>,
    );

  it('visitors make a free account or sign in, and come back', () => {
    head(false, false);
    expect(screen.getByRole('link', { name: 'Join free' })).toHaveAttribute('href', '/open-community?next=j');
    expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/login?next=%2Fclubs%2Fbook-club');
    expect(screen.queryByRole('button', { name: 'Join club' })).toBeNull();
  });

  it('signed in: Join, once joined Leave and the channel', () => {
    const { unmount } = head(false, true);
    expect(screen.getByRole('button', { name: 'Join club' })).toBeInTheDocument();
    unmount();
    head(true, true, '/open-community?next=x');
    expect(screen.getByRole('button', { name: 'Leave club' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Open club group' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Join club' })).toBeNull();
  });
});
