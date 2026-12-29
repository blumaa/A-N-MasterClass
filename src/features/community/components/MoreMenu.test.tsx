import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { MoreMenu } from './MoreMenu';

const sent = (action: ReturnType<typeof vi.fn>) => Object.fromEntries((action.mock.calls[0]![1] as FormData).entries());
const open = () => fireEvent.click(screen.getByRole('button', { name: 'More' }));
const pick = (name: string) => fireEvent.click(screen.getByRole('menuitem', { name }));

describe('MoreMenu', () => {
  it('no button when there is nothing to do', () => {
    render(<MoreMenu label="More" items={[]} action={vi.fn()} />);
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('runs an item at once; a refusal shows as a toast', async () => {
    const action = vi.fn(async () => ({ message: 'You cannot do that here.' }));
    render(<MoreMenu label="More" items={[{ label: 'Pin', fields: { op: 'pinPost', postId: 'p1' } }]} action={action} />);
    open();
    pick('Pin');
    expect(await screen.findByText('You cannot do that here.')).toBeInTheDocument();
    expect(sent(action)).toEqual({ op: 'pinPost', postId: 'p1' });
  });

  it('asks before a destructive item', async () => {
    const action = vi.fn(async () => null);
    render(<MoreMenu label="More" items={[{ label: 'Delete', fields: { op: 'deletePost' }, confirm: { title: 'Delete this post?' } }]} action={action} />);
    open();
    pick('Delete');
    expect(screen.getByText('Delete this post?')).toBeInTheDocument();
    expect(action).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    await waitFor(() => expect(sent(action)).toEqual({ op: 'deletePost' }));
    await waitFor(() => expect(screen.queryByText('Delete this post?')).toBeNull());
  });

  it('reports with a reason, thanks the reporter and closes', async () => {
    const action = vi.fn(async () => ({ message: 'Thanks', ok: true as const }));
    render(<MoreMenu label="More" items={[]} action={vi.fn()} report={{ action, targetType: 'comment', targetId: 'c1' }} />);
    open();
    pick('Report');
    fireEvent.change(screen.getByLabelText('Reason (optional)'), { target: { value: 'rude' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send report' }));
    expect(await screen.findByText('Thanks')).toBeInTheDocument();
    expect(sent(action)).toEqual({ op: 'report', targetType: 'comment', targetId: 'c1', reason: 'rude' });
    await waitFor(() => expect(screen.queryByLabelText('Reason (optional)')).toBeNull());
  });
});
