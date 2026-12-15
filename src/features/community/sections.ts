// Community sections outside the forum (G30): top bar Community | Events | Members, each section's
// tabs. Built from the nav flags the viewer's access groups switch on. Pure.
import type { NavItem } from '@/lib/data/types';
import type { CommunityNav } from './api/nav';
import { challengesHref, communityIndexHref, eventsHref, leaderboardHref, membersHref } from './paths';

type Flags = Pick<CommunityNav, 'meetups' | 'challenges' | 'directory' | 'leaderboard'>;

const on = (tabs: readonly (NavItem | false)[]): NavItem[] => tabs.filter((t): t is NavItem => t !== false);

export const eventTabs = (nav: Flags): NavItem[] =>
  on([nav.meetups && { label: 'Meetups', href: eventsHref }, nav.challenges && { label: 'Challenges', href: challengesHref }]);

export const memberTabs = (nav: Flags): NavItem[] =>
  on([nav.directory && { label: 'Directory', href: membersHref }, nav.leaderboard && { label: 'Leaderboard', href: leaderboardHref() }]);

/** A section links to its first tab that is on; a section with none is left out. */
const section = (label: string, tabs: NavItem[]): NavItem | false => (tabs[0] ? { label, href: tabs[0].href } : false);

export const sectionLinks = (nav: Flags): NavItem[] =>
  on([{ label: 'Community', href: communityIndexHref }, section('Events', eventTabs(nav)), section('Members', memberTabs(nav))]);
