import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { zonedToUtc } from '@/lib/format/zoned';
import type { Meetup } from '@/lib/data/types';
import type { ClubDialog } from '../api/clubDialog';
import type { MeetupItem } from '../api/meetups';
import { MeetingDialog } from './MeetingDialog';

vi.mock('../eventsActions', () => ({ editEventsAction: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ replace: vi.fn() }) }));

const berlin = (local: string) => zonedToUtc(local, 'Europe/Berlin')!;
const meetup: Meetup = {
  id: 'm1',
  communityId: 'c1',
  accessGroupId: 'g1',
  channelId: null,
  title: 'Chapter 1',
  description: 'Read it',
  location: 'https://zoom.us/j/1',
  timeZone: 'Europe/Berlin',
  startsAt: berlin('2030-01-07T18:00'),
  endsAt: berlin('2030-01-07T19:30'),
  replayVimeoId: null,
  repeat: null,
  createdAt: berlin('2029-12-01T00:00'),
};
const weekly = { freq: 'weekly', every: 1, days: [], count: null, until: null } as unknown as Meetup['repeat'];
const { location: _location, ...rest } = { ...meetup, repeat: weekly };
const item: MeetupItem = { ...rest, key: 'm1_1', occurrence: 1, state: 'upcoming', joinUrl: null, rsvpCount: 2, going: false };

const show = (dialog: ClubDialog) =>
  render(
    <MeetingDialog
      dialog={dialog}
      timeZone="Europe/Berlin"
      target={{ communityId: 'c1', accessGroupId: 'g1', channelId: 'ch1' }}
      closeHref="/close"
      seriesHref={(id) => `/series/${id}`}
    />,
  );
const hidden = (name: string) => document.querySelector(`input[name="${name}"]`);

describe('MeetingDialog', () => {
  it('add: on the picked day, link prefilled, posts to the club group', () => {
    show({ kind: 'add', date: '2030-01-07', location: 'https://zoom.us/j/9' });
    expect(screen.getByRole('dialog', { name: 'New meeting' })).toBeInTheDocument();
    expect(screen.getByLabelText('Date')).toHaveValue('2030-01-07');
    expect(screen.getByLabelText('Join link (https)')).toHaveValue('https://zoom.us/j/9');
    expect(screen.getByLabelText('Time zone')).toHaveValue('Europe/Berlin');
    expect(screen.queryByLabelText('Replay (Vimeo link or id)')).toBeNull();
    expect(hidden('op')).toHaveValue('createMeetup');
    expect(hidden('accessGroupId')).toHaveValue('g1');
    expect(hidden('channelId')).toHaveValue('ch1');
    expect(screen.getByRole('button', { name: 'Add meeting' })).toBeInTheDocument();
  });

  it('one-off: every field in its own zone, delete; replay once it is over', () => {
    const { unmount } = show({ kind: 'meeting', meetup, ended: false });
    expect(screen.getByLabelText('Starts')).toHaveValue('18:00');
    expect(screen.getByLabelText('Ends')).toHaveValue('19:30');
    expect(screen.queryByLabelText('Replay (Vimeo link or id)')).toBeNull();
    expect(screen.getByRole('button', { name: 'Delete meeting' })).toBeInTheDocument();
    unmount();
    show({ kind: 'meeting', meetup, ended: true });
    expect(screen.getByLabelText('Replay (Vimeo link or id)')).toBeInTheDocument();
  });

  it('series date: scoped edit and cancel, and the way to the whole series', () => {
    show({ kind: 'date', meeting: item });
    expect(hidden('op')).toHaveValue('editOccurrence');
    expect(hidden('occurrence')).toHaveValue('1');
    expect(hidden('timeZone')).toHaveValue('Europe/Berlin');
    expect(screen.getByText(/Repeats: Weekly on Mon/)).toHaveTextContent('Europe/Berlin');
    expect(screen.getAllByLabelText('Apply to')).toHaveLength(2);
    expect(screen.getAllByRole('option', { name: 'This meeting only' })).toHaveLength(2);
    expect(screen.queryByLabelText('Join link (https)')).toBeNull();
    expect(screen.getByRole('button', { name: 'Cancel meeting' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Change join link or repeat' })).toHaveAttribute('href', '/series/m1');
  });

  it('whole series: says so and deletes all', () => {
    show({ kind: 'meeting', meetup: { ...meetup, repeat: weekly }, ended: true });
    expect(screen.getByRole('dialog', { name: 'Edit series' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Delete all meetings' })).toBeInTheDocument();
    expect(screen.queryByLabelText('Replay (Vimeo link or id)')).toBeNull();
  });
});
