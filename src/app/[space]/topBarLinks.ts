// Top bar link lists. Signed in, Home (G35) is always first: header, Studio, hub. Signed out: Join free last.
// Hub (platform host, G29): Discover + Community.
// Hub community members also get the sections Community, Events, Members (G30).
// Space: Community goes into Discover Kinbaku, signed in (G31: one community, the space's channels inside).
// Clubs (G32) while the space has a published one. Library (G39) while it is on, for people of the space.
// Account menu: Moderation (channel moderators, G30), Studio (staff), Settings.
// Notifications live on the bell, messages on the envelope.
import { clubsHref } from '@/features/clubs/paths';
import { communityIndexHref, moderationHref } from '@/features/community/paths';
import { studioHref } from '@/features/studio/paths';
import { VIEW_AS, type ViewAs } from '@/lib/auth/viewAsMode';
import type { NavItem } from '@/lib/data/types';
import { homeHref, platformJoinHref } from '@/lib/platformPaths';
import { libraryHref, openCommunityAt, openCommunityHref, settingsHref } from '@/lib/routes';

const DISCOVER: NavItem = { label: 'Discover', href: '/' };
const COMMUNITY: NavItem[] = [{ label: 'Community', href: communityIndexHref }];
const CLUBS: NavItem = { label: 'Clubs', href: clubsHref };
const LIBRARY: NavItem = { label: 'Library', href: libraryHref };
const SPACE_COMMUNITY: NavItem = { label: 'Community', href: openCommunityHref };

/** `sections` (hub only): Community, Events, Members the viewer may open (none while signed out). */
type HeaderInput = { site: NavItem[]; signedIn: boolean; studio: boolean; hub?: boolean; clubs?: boolean; library?: boolean; sections?: NavItem[] };

/** `links` plus each of `more` whose href is not there yet. */
const withNew = (links: NavItem[], more: NavItem[]): NavItem[] => [...links, ...more.filter((m) => !links.some((l) => l.href === m.href))];

export function headerLinks({ site, signedIn, studio, hub = false, clubs = false, library = false, sections = [] }: HeaderInput): NavItem[] {
  const home: NavItem = { label: 'Home', href: homeHref(hub) };
  if (studio) return [home, { label: 'View site', href: hub ? communityIndexHref : '/' }];
  const links = hub
    ? [DISCOVER, ...(sections.length > 0 ? sections : COMMUNITY)]
    : withNew(site, [...(clubs ? [CLUBS] : []), ...(library ? [LIBRARY] : []), SPACE_COMMUNITY]);
  return signedIn ? [home, ...links] : [...links, { label: 'Join free', href: hub ? platformJoinHref : openCommunityAt(platformJoinHref) }];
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
