// Top bar link lists. Header: site links + Library for members (G0 Kajabi); Studio: View site only.
// Hub (platform host, G29): Discover home + Community (+ Join free signed out), nothing to buy so no Library.
// Account menu: Library (not hub), Studio (staff), Settings. Notifications live on the bell.
import { communityIndexHref } from '@/features/community/paths';
import { studioHref } from '@/features/studio/paths';
import type { NavItem } from '@/lib/data/types';
import { platformJoinHref } from '@/lib/platformPaths';
import { libraryHref, settingsHref } from '@/lib/routes';

const LIBRARY: NavItem = { label: 'Library', href: libraryHref };
const HUB_LINKS: NavItem[] = [
  { label: 'Discover', href: '/' },
  { label: 'Community', href: communityIndexHref },
];

type HeaderInput = { site: NavItem[]; signedIn: boolean; studio: boolean; hub?: boolean };

export function headerLinks({ site, signedIn, studio, hub = false }: HeaderInput): NavItem[] {
  if (studio) return [{ label: 'View site', href: hub ? communityIndexHref : '/' }];
  if (hub) return signedIn ? HUB_LINKS : [...HUB_LINKS, { label: 'Join free', href: platformJoinHref }];
  if (!signedIn || site.some((l) => l.href === libraryHref)) return site;
  return [...site, LIBRARY];
}

export const accountLinks = (staff: boolean, hub = false): NavItem[] => [
  ...(hub ? [] : [LIBRARY]),
  ...(staff ? [{ label: 'Studio', href: studioHref }] : []),
  { label: 'Settings', href: settingsHref },
];
