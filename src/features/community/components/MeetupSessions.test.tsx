import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { Meetup } from '@/lib/data/types';
import { zonedToUtc } from '@/lib/format/zoned';
import type { StudioSession } from '../api/meetupSessions';
import { MeetupEditor } from './MeetupEditor';
import { MeetupSessions } from './MeetupSessions';

vi.mock('../eventsActions', () => ({ editEventsAction: vi.fn() }));

const berlin = (local: string) => zonedToUtc(local, 'Europe/Berlin')!;
const meetup: Meetup = {
  id: 'm1',
  communityId: 'c1',
  accessGroupId: 'g1',
  channelId: null,
  title: 'Q&A',
  description: '',
  location: 'https://zoom.us/j/1',
  timeZone: 'Europe/Berlin',
  startsAt: berlin('2026-11-04T19:00'),
  endsAt: berlin('2026-11-04T20:00'),
  replayVimeoId: null,
  repeat: { freq: 'weekly', every: 1, days: [5], count: 6, until: null },
  createdAt: berlin('2026-11-01T00:00'),
};
const session = (n: number, over: Partial<StudioSession> = {}): StudioSession => ({
  n,
  key: n === 0 ? 'm1' : `m1_${n}`,
  title: 'Q&A',
  description: '',
  startsAt: berlin('2026-11-06T19:00'),
  endsAt: berlin('2026-11-06T20:00'),
  replayVimeoId: null,
  cancelled: false,
  rsvpCount: 2,
  ...over,
});

const openMenu = (label: string | RegExp) => fireEvent.click(screen.getByRole('button', { name: label }));
const pickItem = async (label: string | RegExp, item: string) => {
  openMenu(label);
  fireEvent.click(await screen.findByRole('menuitem', { name: item }));
  return within(await screen.findByRole('dialog'));
};

describe('MeetupSessions', () => {
  it('lists events in the meetup zone with scoped edit and cancel; cancelled ones are read-only', async () => {
    const page = <MeetupSessions meetup={meetup} past={[session(0)]} upcoming={[session(1), session(2, { cancelled: true })]} />;
    render(page);
    expect(screen.getByText('Repeats: Weekly on Wed, Fri, 6 times. Times are in Europe/Berlin.')).toBeInTheDocument();
    const upcoming = within(screen.getByRole('list', { name: 'Upcoming events' }));
    expect(upcoming.getByText('Cancelled')).toBeInTheDocument();
    // Only the running one has a menu.
    expect(upcoming.getAllByRole('button')).toHaveLength(1);
    expect(screen.getByRole('list', { name: 'Past events' })).toBeInTheDocument();
    fireEvent.click(upcoming.getByRole('button'));
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Edit' }));
    const edit = within(await screen.findByRole('dialog'));
    expect(edit.getByLabelText('Starts (Europe/Berlin)')).toHaveValue('2026-11-06T19:00');
    expect(edit.getByLabelText('Apply to')).toBeInTheDocument();
    cleanup();
    render(<MeetupSessions meetup={meetup} past={[]} upcoming={[session(1)]} />);
    const cancel = await pickItem(/^More for/, 'Cancel event');
    expect(cancel.getByLabelText('Apply to')).toBeInTheDocument();
    expect(cancel.getByRole('button', { name: 'Cancel event' })).toBeInTheDocument();
  });

  it('a one-off has no scope choice', async () => {
    render(<MeetupSessions meetup={{ ...meetup, repeat: null }} past={[]} upcoming={[session(0)]} />);
    await pickItem(/^More for/, 'Edit');
    expect(screen.queryByLabelText('Apply to')).toBeNull();
    expect(document.querySelector('input[name="scope"]')).toHaveValue('all');
  });
});

describe('MeetupEditor', () => {
  it('links to the events of a series and prefills the repeat', async () => {
    render(<MeetupEditor communityId="c1" groups={[]} channels={[]} meetups={[{ ...meetup, rsvpCount: 4 }]} sessionHref={(id) => `/studio/communities/c1/events/${id}`} />);
    expect(screen.getByRole('link', { name: /Q&A/ })).toHaveAttribute('href', '/studio/communities/c1/events/m1');
    expect(screen.getByText(/Weekly on Wed, Fri, 6 times/)).toBeInTheDocument();
    expect(screen.queryByText(/4 going/)).toBeNull();
    const row = await pickItem('More for Q&A', 'Edit series');
    expect(row.getByLabelText('Repeat')).toHaveValue('weekly');
    expect(row.getByLabelText('Repeat ends')).toHaveValue('count');
    expect(row.getByLabelText('Number of times')).toHaveValue(6);
    expect(row.getByRole('checkbox', { name: 'Fri' })).toBeChecked();
    expect(row.getByRole('checkbox', { name: 'Mon' })).not.toBeChecked();
  });
});
