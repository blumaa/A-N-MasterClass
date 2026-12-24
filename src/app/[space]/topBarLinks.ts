// Top bar link lists. Header: site links + Library for members (G0 Kajabi); Studio: View site only.
// Hub (platform host, G29): Discover home + Community (+ Join free signed out), nothing to buy so no Library.
// Hub community members also get the sections Community, Events, Members (G30).
// Space: Community goes into Discover Kinbaku, signed in (G31: one community, the space's channels inside).
// Clubs (G32) while the space has a published one.
// Account menu: My activity (G33, on the platform host), Library (not hub), Moderation (channel moderators, G30), Studio (staff), Settings.
// Notifications live on the bell, messages on the envelope.
import { clubsHref } from '@/features/clubs/paths';
import { communityIndexHref, moderationHref, openCommunityAt, openCommunityHref } from '@/features/community/paths';
import { studioHref } from '@/features/studio/paths';
import type { NavItem } from '@/lib/data/types';
import { platformActivityHref, platformJoinHref } from '@/lib/platformPaths';
import { libraryHref, settingsHref } from '@/lib/routes';

const LIBRARY: NavItem = { label: 'Library', href: libraryHref };
const DISCOVER: NavItem = { label: 'Discover', href: '/' };
const COMMUNITY: NavItem[] = [{ label: 'Community', href: communityIndexHref }];
const CLUBS: NavItem = { label: 'Clubs', href: clubsHref };
const SPACE_COMMUNITY: NavItem = { label: 'Community', href: openCommunityHref };

/** `sections` (hub only): Community, Events, Members the viewer may open (none while signed out). */
type HeaderInput = { site: NavItem[]; signedIn: boolean; studio: boolean; hub?: boolean; clubs?: boolean; sections?: NavItem[] };

/** `links` plus each of `more` whose href is not there yet. */
const withNew = (links: NavItem[], more: NavItem[]): NavItem[] => [...links, ...more.filter((m) => !links.some((l) => l.href === m.href))];

export function headerLinks({ site, signedIn, studio, hub = false, clubs = false, sections = [] }: HeaderInput): NavItem[] {
  if (studio) return [{ label: 'View site', href: hub ? communityIndexHref : '/' }];
  if (hub) {
    const links = [DISCOVER, ...(sections.length > 0 ? sections : COMMUNITY)];
    return signedIn ? links : [...links, { label: 'Join free', href: platformJoinHref }];
  }
  return withNew(site, [...(clubs ? [CLUBS] : []), SPACE_COMMUNITY, ...(signedIn ? [LIBRARY] : [])]);
}

type AccountInput = { staff: boolean; hub?: boolean; moderation?: boolean };

export const accountLinks = ({ staff, hub = false, moderation = false }: AccountInput): NavItem[] => [
  { label: 'My activity', href: hub ? platformActivityHref : openCommunityAt(platformActivityHref) },
  ...(hub ? [] : [LIBRARY]),
  ...(moderation ? [{ label: 'Moderation', href: moderationHref }] : []),
  ...(staff ? [{ label: 'Studio', href: studioHref }] : []),
  { label: 'Settings', href: settingsHref },
];
