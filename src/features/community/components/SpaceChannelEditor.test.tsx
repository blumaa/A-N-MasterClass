import { fireEvent, render, screen, within } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import type { Channel } from '@/lib/data/types';
import { SpaceChannelEditor } from './SpaceChannelEditor';

vi.mock('../actions', () => ({ editCommunityAction: vi.fn() }));

const channel = (id: string, title: string): Channel =>
  ({ id, title, kind: 'feed', privacy: 'public', readOnly: false, communityId: 'hub', accessGroupId: 'g', position: 0 }) as Channel;

it('empty: says where the channels live and offers the first one', () => {
  render(<SpaceChannelEditor organization="Old-Time Fiddle" channels={[]} />);
  expect(screen.getByText(/inside the Old-Time Fiddle community/)).toBeInTheDocument();
  expect(screen.getByText('No private groups yet')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'New group' })).toBeInTheDocument();
});

it('lists channels with edit, move and delete; no privacy or group pickers', async () => {
  render(<SpaceChannelEditor organization="Old-Time Fiddle" channels={[channel('a', 'Porch'), channel('b', 'Jam')]} />);
  expect(within(screen.getByRole('list', { name: 'Groups' })).getAllByRole('listitem')).toHaveLength(2);
  expect(screen.getAllByRole('button', { name: 'Move down' })).toHaveLength(1);
  fireEvent.click(screen.getByRole('button', { name: 'More for Porch' }));
  expect(await screen.findByRole('menuitem', { name: 'Delete' })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('menuitem', { name: 'Edit' }));
  expect(await screen.findByDisplayValue('Porch')).toBeInTheDocument();
  expect(screen.queryByLabelText('Who sees it')).toBeNull();
  expect(screen.queryByLabelText('Access level')).toBeNull();
});
