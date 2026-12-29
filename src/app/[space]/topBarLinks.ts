// Top bar link lists. Signed in, Home (G35) is always first: header, Studio, hub. Signed out: Join free last.
// Hub (the organization's address, G45): Discover + Community.
// Hub community members also get the sections Community, Events, Members (G30).
// Space: Community goes to its organization, signed in (G31: one community, the space's channels inside).
// Programs (G53) while the space has a published one: opens the list on its front page (no list page, G35).
// Clubs (G32) while the space has a published one. Library (G39) while it is on, for people of the space.
// Account menu: Moderation (channel moderators, G30), Studio (staff), Settings.
// Notifications live on the bell, messages on the envelope.
import { clubsHref } from '@/features/clubs/paths';
import { communityIndexHref, moderationHref } from '@/features/community/paths';
import { studioHref } from '@/features/studio/paths';
import { VIEW_AS, type ViewAs } from '@/lib/auth/viewAsMode';
import type { NavItem } from '@/lib/data/types';
import { homeHref, joinHref } from '@/lib/organizationPaths';
import { libraryHref, openCommunityHref, settingsHref, spaceOffersHref } from '@/lib/routes';

/** `under`: address its pages live below, when that is not `href`. Marks the entry there. */
export type MenuItem = NavItem & { under?: string };

const DISCOVER: NavItem = { label: 'Discover', href: '/' };
const COMMUNITY: NavItem[] = [{ label: 'Community', href: communityIndexHref }];
const PROGRAMS: MenuItem = { label: 'Programs', href: spaceOffersHref, under: '/programs' };
const CLUBS: NavItem = { label: 'Clubs', href: clubsHref };
const LIBRARY: NavItem = { label: 'Library', href: libraryHref };
const SPACE_COMMUNITY: NavItem = { label: 'Community', href: openCommunityHref };

/** `sections` (hub only): Community, Events, Members the viewer may open (none while signed out). */
type HeaderInput = { site: NavItem[]; signedIn: boolean; studio: boolean; hub?: boolean; programs?: boolean; clubs?: boolean; library?: boolean; sections?: NavItem[] };

/** `links` plus each of `more` whose href is not there yet. */
const withNew = (links: MenuItem[], more: MenuItem[]): MenuItem[] => [...links, ...more.filter((m) => !links.some((l) => l.href === m.href))];

export function headerLinks({ site, signedIn, studio, hub = false, programs = false, clubs = false, library = false, sections = [] }: HeaderInput): MenuItem[] {
  const home: NavItem = { label: 'Home', href: homeHref(hub) };
  if (studio) return [home, { label: 'View site', href: hub ? communityIndexHref : '/' }];
  const links = hub
    ? [DISCOVER, ...(sections.length > 0 ? sections : COMMUNITY)]
    : withNew(site, [...(programs ? [PROGRAMS] : []), ...(clubs ? [CLUBS] : []), ...(library ? [LIBRARY] : []), SPACE_COMMUNITY]);
  return signedIn ? [home, ...links] : [...links, { label: 'Join free', href: joinHref(hub) }];
}

type AccountInput = { staff: boolean; moderation?: boolean };

export const accountLinks = ({ staff, moderation = false }: AccountInput): NavItem[] => [
  ...(moderation ? [{ label: 'Moderation', href: moderationHref }] : []),
  ...(staff ? [{ label: 'Studio', href: studioHref }] : []),
  { label: 'Settings', href: settingsHref },
];

/** Preview switches in the account menu (G38): the modes not on, then the way back (null) during one.
 * Nothing is sold on the hub, so no "hasn't paid" there. */
export const previewChoices = (current: ViewAs | undefined, hub: boolean): (ViewAs | null)[] => [
  ...VIEW_AS.filter((m) => m !== current && !(hub && m === 'unpaid')),
  ...(current ? [null] : []),
];
