import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { AccessGroup, Challenge } from '@/lib/data/types';
import type { MeetupItem } from '../api/meetups';
import { ChallengeEditor } from './ChallengeEditor';
import { LeaderboardTable } from './Leaderboard';
import { MeetupDetail, MeetupList } from './Meetups';

vi.mock('../eventsActions', () => ({ editEventsAction: vi.fn() }));

const NOW = new Date('2026-11-10T18:00:00Z');
const meetup = (over: Partial<MeetupItem> = {}): MeetupItem => ({
  id: 'm1',
  communityId: 'c1',
  accessGroupId: 'g1',
  channelId: null,
  title: 'Q&A',
  description: '',
  timeZone: 'Europe/Berlin',
  startsAt: NOW,
  endsAt: new Date(NOW.getTime() + 3_600_000),
  replayVimeoId: null,
  repeat: null,
  createdAt: NOW,
  key: 'm1',
  occurrence: 0,
  state: 'upcoming',
  joinUrl: null,
  rsvpCount: 2,
  going: false,
  ...over,
});
const noop = vi.fn(async () => null);

describe('MeetupDetail', () => {
  it('shows the time in the event zone and hides the join link until it opens', () => {
    render(<MeetupDetail meetup={meetup()} viewerZone={null} action={noop} signedIn />);
    expect(screen.getByText(/Nov 10, 2026, 7:00 PM GMT\+1/)).toBeInTheDocument();
    expect(screen.getByText(/join link appears 15 minutes before/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'RSVP' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Add to calendar' })).toHaveAttribute('href', '/events/meetups/m1/event.ics');
  });

  it('links one occurrence of a repeating meetup and RSVPs to it', () => {
    const repeat = { freq: 'weekly' as const, every: 1, days: [], count: null, until: null };
    const { container } = render(
      <MeetupDetail meetup={meetup({ repeat, key: 'm1_3', occurrence: 3 })} viewerZone="Europe/Berlin" action={noop} signedIn />,
    );
    expect(screen.getByText('Repeats: Weekly on Tue')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Add to calendar' })).toHaveAttribute('href', '/events/meetups/m1_3/event.ics');
    expect(container.querySelector('input[name="occurrence"]')).toHaveValue('3');
  });

  it('shows the join link when joinable and no RSVP for guests', () => {
    render(
      <MeetupDetail meetup={meetup({ state: 'live', joinUrl: 'https://zoom.us/j/1' })} viewerZone={null} action={noop} signedIn={false} />,
    );
    expect(screen.getByRole('link', { name: 'Join meetup' })).toHaveAttribute('href', 'https://zoom.us/j/1');
    expect(screen.queryByRole('button', { name: 'RSVP' })).toBeNull();
  });

  it("shows the member's zone first and the meetup's own time as secondary", () => {
    const repeat = { freq: 'weekly' as const, every: 1, days: [], count: null, until: null };
    render(<MeetupDetail meetup={meetup({ repeat })} viewerZone="Asia/Tokyo" action={noop} signedIn />);
    expect(screen.getByText('Nov 11, 2026, 3:00 AM GMT+9 – Nov 11, 2026, 4:00 AM GMT+9 · 2 going')).toBeInTheDocument();
    expect(screen.getByText("Meetup's time: Nov 10, 2026, 7:00 PM GMT+1 – Nov 10, 2026, 8:00 PM GMT+1")).toBeInTheDocument();
    expect(screen.getByText('Repeats: Weekly on Tue (Europe/Berlin)')).toBeInTheDocument();
  });

  it('drops the secondary line when the zones read the same', () => {
    render(<MeetupDetail meetup={meetup()} viewerZone="Europe/Paris" action={noop} signedIn />);
    expect(screen.queryByText(/Meetup's time/)).toBeNull();
  });
});

describe('MeetupList', () => {
  it("lists occurrences in the member's zone with the meetup's own time", () => {
    const list = {
      upcoming: [
        meetup(),
        meetup({ key: 'm1_1', occurrence: 1, startsAt: new Date('2026-11-17T18:00:00Z'), endsAt: new Date('2026-11-17T19:00:00Z') }),
      ],
      past: [],
    };
    render(<MeetupList meetups={list} viewerZone="Asia/Tokyo" />);
    expect(screen.getByText(/^Nov 11, 2026, 3:00 AM GMT\+9 – .* · Meetup's time: Nov 10, 2026, 7:00 PM GMT\+1/)).toBeInTheDocument();
    expect(screen.getByText(/^Nov 18, 2026, 3:00 AM GMT\+9/)).toBeInTheDocument();
  });

  it("uses the meetup's zone when the member's zone is unknown", () => {
    render(<MeetupList meetups={{ upcoming: [meetup()], past: [] }} viewerZone={null} />);
    expect(screen.getByText(/^Nov 10, 2026, 7:00 PM GMT\+1 – Nov 10, 2026, 8:00 PM GMT\+1 · 2 going$/)).toBeInTheDocument();
  });
});

describe('LeaderboardTable', () => {
  it('lists ranks with points, marks the period and the viewer rank', () => {
    const rows = [
      { rank: 1, author: { id: 'a', name: 'Ada' }, points: 5 },
      { rank: 2, author: { id: 'b', name: 'Bo' }, points: 1 },
    ];
    render(<LeaderboardTable board={{ period: 'week', rows, mine: { rank: 2, points: 1 } }} />);
    const list = screen.getByRole('list', { name: 'Leaderboard, this week' });
    expect(within(list).getByText('Ada')).toBeInTheDocument();
    expect(within(list).getByText('5 points')).toBeInTheDocument();
    expect(screen.getByText('You are #2 with 1 point.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'All time' })).toHaveAttribute('href', expect.stringContaining('/members/leaderboard'));
  });
});

describe('ChallengeEditor', () => {
  it('lists challenges; edit prefills times in UTC; a new one offers the access groups', async () => {
    const group: AccessGroup = { id: 'g1', communityId: 'c1', title: 'Members' } as AccessGroup;
    const c: Challenge = {
      id: 'x1',
      communityId: 'c1',
      accessGroupId: 'g1',
      title: 'Tie a day',
      description: '',
      prize: null,
      startsAt: NOW,
      endsAt: new Date(NOW.getTime() + 86_400_000),
      showBeforeStart: false,
      createdAt: NOW,
    };
    render(<ChallengeEditor communityId="c1" groups={[group]} challenges={[{ ...c, entryCount: 3 }]} />);
    expect(within(screen.getByRole('list', { name: 'Challenges' })).getByText(/3 entries/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'More for Tie a day' }));
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Edit' }));
    expect(await screen.findByLabelText('Starts')).toHaveValue('2026-11-10T18:00');
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    fireEvent.click(screen.getByRole('button', { name: 'New challenge' }));
    expect(screen.getByRole('option', { name: 'Members' })).toBeInTheDocument();
  });
});
