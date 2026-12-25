import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ToastProvider } from '@/components/ui/mds';
import type { Product } from '@/lib/data/types';
import { ClubCards, ClubEmailSettings, ClubHead } from './MemberClubs';

const { action } = vi.hoisted(() => ({ action: vi.fn(async (_prev: unknown, _form: FormData) => null) }));
vi.mock('../actions', () => ({ clubMembershipAction: action }));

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
  const head = (joined: boolean, signedIn: boolean, channelHref: string | null = null, paid = false) =>
    render(
      <ToastProvider regionLabel="Notifications" dismissLabel="Dismiss">
        <ClubHead club={club} joined={joined} signedIn={signedIn} paid={paid} joinHref="/open-community?next=j" channelHref={channelHref} />
      </ToastProvider>,
    );

  it('visitors make a free account or sign in, and come back', () => {
    head(false, false);
    expect(screen.getByRole('link', { name: 'Join free' })).toHaveAttribute('href', '/open-community?next=j');
    expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/login?next=%2Fclubs%2Fbook-club');
    expect(screen.queryByRole('button', { name: 'Join club' })).toBeNull();
  });

  it('paid: no way to join here, the page has the Buy button; visitors may still sign in', () => {
    const { unmount } = head(false, false, null, true);
    expect(screen.getAllByRole('link').map((a) => a.textContent)).toEqual(['Sign in']);
    unmount();
    head(false, true, null, true);
    expect(screen.queryByRole('button')).toBeNull();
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

describe('ClubEmailSettings', () => {
  it('shows the saved choices and posts the ones left on', async () => {
    render(<ClubEmailSettings clubId="c1" emails={{ emailReminders: true, emailMessages: false }} />);
    const reminders = screen.getByRole('switch', { name: 'Meeting reminders' });
    expect([reminders, screen.getByRole('switch', { name: 'Club messages' })].map((s) => (s as HTMLInputElement).checked)).toEqual([true, false]);
    fireEvent.click(reminders);
    fireEvent.click(screen.getByRole('button', { name: 'Save email settings' }));
    await vi.waitFor(() => expect(action).toHaveBeenCalled());
    const form = action.mock.calls[0]![1];
    expect([form.get('op'), form.get('clubId'), form.getAll('on')]).toEqual(['emails', 'c1', []]);
  });
});
