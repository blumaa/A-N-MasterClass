import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { NotificationBell } from './NotificationBell';

vi.mock('@/features/community/actions', () => ({ markAllReadAction: vi.fn(async () => null) }));

const items = [
  { id: 'n1', text: 'Sam commented on your post', href: '/community/porch/posts/p1', createdAt: '2026-12-01T10:00:00.000Z', unread: true },
  { id: 'n2', text: 'Lena reacted to your contribution', href: null, createdAt: '2026-11-30T10:00:00.000Z', unread: false },
];

function mockFetch(body: unknown, ok = true) {
  const fetch = vi.fn(async () => new Response(JSON.stringify(body), { status: ok ? 200 : 500 }));
  vi.stubGlobal('fetch', fetch);
  return fetch;
}

afterEach(() => vi.unstubAllGlobals());

describe('NotificationBell', () => {
  it('opens a popover with the newest notifications, loaded on open', async () => {
    const fetch = mockFetch({ items });
    render(<NotificationBell unread={1} />);
    expect(fetch).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Notifications, 1 unread' }));

    expect(fetch).toHaveBeenCalledWith('/notifications/recent.json', expect.objectContaining({ cache: 'no-store' }));
    const panel = await screen.findByRole('dialog', { name: 'Notifications' });
    expect(await within(panel).findByRole('link', { name: /Sam commented on your post/ })).toHaveAttribute('href', '/community/porch/posts/p1');
    expect(within(panel).getByText('Lena reacted to your contribution')).toBeInTheDocument();
    expect(within(panel).getByRole('link', { name: 'View all' })).toHaveAttribute('href', '/notifications');
    expect(within(panel).getByRole('button', { name: 'Mark all read' })).toBeInTheDocument();
  });

  it('says so when there is nothing, without a mark-all button', async () => {
    mockFetch({ items: [] });
    render(<NotificationBell unread={0} />);
    fireEvent.click(screen.getByRole('button', { name: 'Notifications' }));
    expect(await screen.findByText('Nothing new')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Mark all read' })).toBeNull();
  });

  it('shows a plain error when loading fails', async () => {
    mockFetch({}, false);
    render(<NotificationBell unread={0} />);
    fireEvent.click(screen.getByRole('button', { name: 'Notifications' }));
    expect(await screen.findByText('Could not load notifications.')).toBeInTheDocument();
  });

  it('reloads the list when the unread count changes while open (after mark all read)', async () => {
    const fetch = mockFetch({ items });
    const { rerender } = render(<NotificationBell unread={1} />);
    fireEvent.click(screen.getByRole('button', { name: 'Notifications, 1 unread' }));
    await screen.findByRole('link', { name: /Sam commented/ });
    rerender(<NotificationBell unread={0} />);
    await waitFor(() => expect(fetch).toHaveBeenCalledTimes(2));
  });
});
