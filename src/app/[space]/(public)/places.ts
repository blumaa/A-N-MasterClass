// Areas of the public side of a space: which one an address is in (strip under the header). Test: every page has one.
import { activeNavHref } from '@/lib/nav/activeNav';
import { clubsHref } from '@/features/clubs/paths';
import { communityIndexHref, moderationHref } from '@/features/community/paths';
import type { NavItem } from '@/lib/data/types';
import { homePath } from '@/lib/organizationPaths';
import { libraryHref, settingsHref, spaceOffersHref } from '@/lib/routes';

/** `href`: page of the area; null = it has none. */
export type Place = { label: string; href: string | null };

/** By first part of the address. */
const PLACES: Readonly<Record<string, Place>> = {
  // Programs and coaching are listed on the space's front page (G35).
  '/programs': { label: 'Programs', href: spaceOffersHref },
  '/coaching': { label: 'Coaching', href: spaceOffersHref },
  [clubsHref]: { label: 'Clubs', href: clubsHref },
  [libraryHref]: { label: 'Library', href: libraryHref },
  [communityIndexHref]: { label: 'Community', href: communityIndexHref },
  '/events': { label: 'Events', href: '/events' },
  '/members': { label: 'Members', href: '/members' },
  '/messages': { label: 'Messages', href: '/messages' },
  '/notifications': { label: 'Notifications', href: '/notifications' },
  [moderationHref]: { label: 'Moderation', href: moderationHref },
  '/blog': { label: 'Blog', href: '/blog' },
  '/checkout': { label: 'Checkout', href: null },
  '/certificates': { label: 'Certificates', href: null },
  [homePath]: { label: 'Home', href: homePath },
  [settingsHref]: { label: 'Settings', href: settingsHref },
};
const PREFIXES = Object.keys(PLACES);

/** Area of `pathname`, else the site's own menu entry for that page (`links`), else null. */
export function placeOf(pathname: string, links: readonly NavItem[]): Place | null {
  const prefix = activeNavHref(pathname, PREFIXES);
  if (prefix) return PLACES[prefix]!;
  return pathname === '/' ? null : (links.find((l) => l.href === pathname) ?? null);
}
