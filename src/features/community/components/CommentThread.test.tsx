import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { CommentNode } from '../api/present';
import { CommentThread } from './CommentThread';

vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock('../uploadActions', () => ({ communityUploadAction: vi.fn() }));

const comment: CommentNode = {
  id: 'c1',
  parentId: null,
  body: 'hi',
  author: { id: 'u1', name: 'Robin' },
  createdAt: new Date('2026-11-10T12:00:00Z'),
  hidden: false,
  reactions: [],
  canDelete: false,
  mine: false,
  replies: [],
};

const thread = (closed: boolean, type: 'post' | 'step' = 'post') => (
  <CommentThread action={vi.fn()} target={{ type, id: 't1' }} comments={[comment]} members={[]} canComment closed={closed} moderate={false} report={vi.fn()} />
);

describe('CommentThread', () => {
  it('open post: reply composer; reply composer only after Reply is clicked', () => {
    render(thread(false));
    expect(screen.getByLabelText('Write a reply')).toBeInTheDocument();
    expect(screen.queryByRole('combobox', { name: 'Reply to Robin' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Reply to Robin' }));
    const box = screen.getByRole('combobox', { name: 'Reply to Robin' });
    expect(box).toHaveFocus();
    fireEvent.keyDown(box, { key: 'Escape' });
    expect(screen.queryByRole('combobox', { name: 'Reply to Robin' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Reply to Robin' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('combobox', { name: 'Reply to Robin' })).toBeNull();
  });

  it('closed thread (locked or unpublished post): no composers, says why', () => {
    render(thread(true));
    expect(screen.queryByLabelText('Write a reply')).toBeNull();
    expect(screen.queryByRole('combobox', { name: 'Reply to Robin' })).toBeNull();
    expect(screen.getByText('Replies are closed.')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'More for this reply by Robin' }));
    expect(screen.getByRole('menuitem', { name: 'Report' })).toBeInTheDocument();
  });

  it('post gets replies, lesson gets comments', () => {
    const { unmount } = render(thread(false));
    expect(screen.getByRole('region', { name: 'Replies' })).toBeInTheDocument();
    expect(screen.queryByText(/comment/i)).toBeNull();
    unmount();
    render(thread(false, 'step'));
    expect(screen.getByRole('region', { name: 'Comments' })).toBeInTheDocument();
    expect(screen.getByLabelText('Write a comment')).toBeInTheDocument();
  });
});
