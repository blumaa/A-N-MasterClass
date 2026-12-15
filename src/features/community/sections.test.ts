import { describe, expect, it } from 'vitest';
import type { CommunityNav } from './api/nav';
import { eventTabs, memberTabs, sectionLinks } from './sections';

const ALL: CommunityNav = { directory: true, dms: null, challenges: true, meetups: true, leaderboard: true, reports: false, live: [] };
const NONE: CommunityNav = { ...ALL, directory: false, challenges: false, meetups: false, leaderboard: false };

describe('sections outside the forum (G30)', () => {
  it('top bar: Community, Events, Members', () => {
    expect(sectionLinks(ALL)).toEqual([
      { label: 'Community', href: '/community' },
      { label: 'Events', href: '/events' },
      { label: 'Members', href: '/members' },
    ]);
  });

  it('Events and Members open their first tab that is on; gone when none is', () => {
    expect(sectionLinks({ ...NONE, challenges: true, leaderboard: true })).toEqual([
      { label: 'Community', href: '/community' },
      { label: 'Events', href: '/events/challenges' },
      { label: 'Members', href: '/members/leaderboard' },
    ]);
    expect(sectionLinks(NONE)).toEqual([{ label: 'Community', href: '/community' }]);
  });

  it('Events tabs: Meetups, Challenges', () => {
    expect(eventTabs(ALL)).toEqual([
      { label: 'Meetups', href: '/events' },
      { label: 'Challenges', href: '/events/challenges' },
    ]);
    expect(eventTabs({ ...NONE, challenges: true }).map((t) => t.label)).toEqual(['Challenges']);
  });

  it('Members tabs: Directory, Leaderboard', () => {
    expect(memberTabs(ALL)).toEqual([
      { label: 'Directory', href: '/members' },
      { label: 'Leaderboard', href: '/members/leaderboard' },
    ]);
    expect(memberTabs({ ...NONE, directory: true }).map((t) => t.label)).toEqual(['Directory']);
  });
});
