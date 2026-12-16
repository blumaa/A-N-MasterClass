import { render, screen, within } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import type { Channel } from '@/lib/data/types';
import { SpaceChannelEditor } from './SpaceChannelEditor';

vi.mock('../actions', () => ({ editCommunityAction: vi.fn() }));

const channel = (id: string, title: string): Channel =>
  ({ id, title, kind: 'feed', privacy: 'public', readOnly: false, communityId: 'hub', accessGroupId: 'g', position: 0 }) as Channel;

it('empty: says where the channels live and offers the first one', () => {
  render(<SpaceChannelEditor channels={[]} />);
  expect(screen.getByText(/inside Discover Kinbaku/)).toBeInTheDocument();
  expect(screen.getByText('No private channels yet.')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Add channel' })).toBeInTheDocument();
});

it('lists channels with rename, move and delete; no privacy or group pickers', () => {
  render(<SpaceChannelEditor channels={[channel('a', 'Porch'), channel('b', 'Jam')]} />);
  const rows = within(screen.getByRole('list', { name: 'Channels' })).getAllByRole('listitem');
  expect(rows).toHaveLength(2);
  expect(within(rows[0]!).getByDisplayValue('Porch')).toBeInTheDocument();
  expect(within(rows[0]!).getByRole('button', { name: 'Delete' })).toBeInTheDocument();
  expect(screen.queryByLabelText('Who sees it')).toBeNull();
  expect(screen.queryByLabelText('Access group')).toBeNull();
});
