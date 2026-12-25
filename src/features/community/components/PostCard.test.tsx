import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { PostItem } from '../api/feed';
import { PostCard } from './PostCard';

vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock('../uploadActions', () => ({ communityUploadAction: vi.fn() }));

const post = (over: Partial<PostItem> = {}): PostItem => ({
  id: 'p1',
  channelId: 'ch1',
  body: 'hello',
  author: { id: 'u1', name: 'Robin' },
  createdAt: new Date('2026-11-10T12:00:00Z'),
  pinned: false,
  hidden: false,
  locked: false,
  status: 'published',
  reactions: [],
  commentCount: 0,
  canDelete: false,
  mine: false,
  photos: [],
  ...over,
});

const action = vi.fn();
const fieldsOf = (button: HTMLElement): Record<string, string> =>
  Object.fromEntries(new FormData(button.closest('form')!).entries()) as Record<string, string>;

const more = () => screen.queryByRole('button', { name: 'More for this post by Robin' });
const menu = (): string[] => {
  fireEvent.click(more()!);
  return screen.getAllByRole('menuitem').map((i) => i.textContent ?? '');
};

describe('PostCard', () => {
  it('moderators pin, lock and hide from the menu', async () => {
    const run = vi.fn(async () => null);
    render(<PostCard post={post()} action={run} href="#x" moderate signedIn />);
    expect(menu()).toEqual(['Pin', 'Lock', 'Hide']);
    fireEvent.click(screen.getByRole('menuitem', { name: 'Lock' }));
    await waitFor(() => expect(run).toHaveBeenCalled());
    const [, sent] = run.mock.calls[0] as unknown as [null, FormData];
    expect(Object.fromEntries(sent.entries())).toEqual({ op: 'lockPost', postId: 'p1', locked: 'true' });
  });

  it('the menu offers the way back', () => {
    render(<PostCard post={post({ pinned: true, locked: true, hidden: true, canDelete: true })} action={action} href="#x" moderate signedIn />);
    expect(menu()).toEqual(['Unpin', 'Unlock', 'Unhide', 'Delete']);
  });

  it('visitors: no menu, and photos wait behind sign-in', () => {
    render(<PostCard post={post({ memberPhotos: 2 })} action={action} href="#x" moderate={false} signedIn={false} report={vi.fn()} />);
    expect(more()).toBeNull();
    expect(screen.getByText('Sign in to see 2 photos.')).toBeInTheDocument();
  });

  it('members see the Locked badge but no menu', () => {
    render(<PostCard post={post({ locked: true })} action={action} href="#x" moderate={false} signedIn />);
    expect(screen.getByText('Locked')).toBeInTheDocument();
    expect(more()).toBeNull();
  });

  it('marks pending and rejected posts for their author', () => {
    const { rerender } = render(<PostCard post={post({ status: 'pending', mine: true })} action={action} href="#x" moderate={false} signedIn />);
    expect(screen.getByText('Waiting for approval')).toBeInTheDocument();
    rerender(<PostCard post={post({ status: 'rejected', mine: true })} action={action} href="#x" moderate={false} signedIn />);
    expect(screen.getByText('Not approved')).toBeInTheDocument();
  });

  it('moderators approve or reject a pending post; a rejected one can still be approved', () => {
    const { rerender } = render(<PostCard post={post({ status: 'pending' })} action={action} href="#x" moderate signedIn />);
    expect(fieldsOf(screen.getByRole('button', { name: 'Approve' }))).toMatchObject({ op: 'reviewPost', postId: 'p1', decision: 'approve' });
    expect(fieldsOf(screen.getByRole('button', { name: 'Reject' }))).toMatchObject({ decision: 'reject' });
    rerender(<PostCard post={post({ status: 'rejected' })} action={action} href="#x" moderate signedIn />);
    expect(screen.getByRole('button', { name: 'Approve' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Reject' })).toBeNull();
  });

  it('offers Report only when given a report action', () => {
    const { rerender } = render(<PostCard post={post()} action={action} href="#x" moderate={false} signedIn />);
    expect(more()).toBeNull();
    rerender(<PostCard post={post()} action={action} href="#x" moderate={false} signedIn report={vi.fn()} />);
    expect(menu()).toEqual(['Report']);
  });
});
