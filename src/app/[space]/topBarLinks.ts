// Top bar link lists (G54). Two rows: the organization's menu, the same on every page of its site, and
// under it, inside a space only, the space's own pages.
// Organization: signed in, Home (G35) first; Discover; Community; for members of the community also
// Events and Members (G30). Signed out: Join free last. On a space the same entries go over with a hand-off.
// Space: its own menu, then Programs (G53) while it has a published one: opens the list on its front page
// (no list page, G35). Clubs (G32) while it has a published one. Library (G39) while on, for its people.
// Account menu: Moderation (channel moderators, G30), Studio (staff), Settings.
// Notifications live on the bell, messages on the envelope.
import { clubsHref } from '@/features/clubs/paths';
import { communityIndexHref, moderationHref } from '@/features/community/paths';
import { studioHref } from '@/features/studio/paths';
import { VIEW_AS, type ViewAs } from '@/lib/auth/viewAsMode';
import type { MenuItem } from '@/components/SpaceMenu/MenuLinks';
import type { NavItem } from '@/lib/data/types';
import { frontPageHref, homeHref, joinHref } from '@/lib/organizationPaths';
import { libraryHref, openCommunityAt, settingsHref, spaceOffersHref } from '@/lib/routes';

const DISCOVER: NavItem = { label: 'Discover', href: frontPageHref };
const COMMUNITY: NavItem = { label: 'Community', href: communityIndexHref };
const PROGRAMS: MenuItem = { label: 'Programs', href: spaceOffersHref, under: '/programs' };
const CLUBS: NavItem = { label: 'Clubs', href: clubsHref };
const LIBRARY: NavItem = { label: 'Library', href: libraryHref };

/** A page of the organization, linked from itself (`hub`) or from one of its spaces. */
const at = (hub: boolean, path: string): string => (hub ? path : openCommunityAt(path));
/** Front page of the organization. */
export const organizationHref = (hub: boolean): string => at(hub, frontPageHref);

/** `sections`: Community, Events, Members the viewer may open (none while signed out). */
type HeaderInput = { signedIn: boolean; studio: boolean; hub: boolean; sections: NavItem[] };

export function headerLinks({ signedIn, studio, hub, sections }: HeaderInput): NavItem[] {
  const home: NavItem = { label: 'Home', href: homeHref(hub) };
  if (studio) return [home, { label: 'View site', href: hub ? communityIndexHref : '/' }];
  const links = [DISCOVER, ...(sections.length > 0 ? sections : [COMMUNITY])].map((l) => ({ ...l, href: at(hub, l.href) }));
  return signedIn ? [home, ...links] : [...links, { label: 'Join free', href: joinHref(hub) }];
}

type SpaceInput = { site: NavItem[]; programs: boolean; clubs: boolean; library: boolean };

/** Second row. An entry the site's own menu already has is not repeated. */
export function spaceLinks({ site, programs, clubs, library }: SpaceInput): MenuItem[] {
  const more = [...(programs ? [PROGRAMS] : []), ...(clubs ? [CLUBS] : []), ...(library ? [LIBRARY] : [])];
  return [...site, ...more.filter((m) => !site.some((l) => l.href === m.href))];
}

type AccountInput = { staff: boolean; hub: boolean; moderation?: boolean };

export const accountLinks = ({ staff, hub, moderation = false }: AccountInput): NavItem[] => [
  ...(moderation ? [{ label: 'Moderation', href: at(hub, moderationHref) }] : []),
  ...(staff ? [{ label: 'Studio', href: studioHref }] : []),
  { label: 'Settings', href: settingsHref },
];

/** Preview switches in the account menu (G38): the modes not on, then the way back (null) during one.
 * Nothing is sold on the hub, so no "hasn't paid" there. */
export const previewChoices = (current: ViewAs | undefined, hub: boolean): (ViewAs | null)[] => [
  ...VIEW_AS.filter((m) => m !== current && !(hub && m === 'unpaid')),
  ...(current ? [null] : []),
];
