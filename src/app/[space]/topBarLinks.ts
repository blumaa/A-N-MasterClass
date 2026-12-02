// Top bar link lists. Header: site links + Library for members (G0 Kajabi); Studio: View site only.
// Account menu: Library, Studio (staff), Settings. Notifications live on the bell.
import { studioHref } from '@/features/studio/paths';
import type { NavItem } from '@/lib/data/types';
import { libraryHref, settingsHref } from '@/lib/routes';

const LIBRARY: NavItem = { label: 'Library', href: libraryHref };

export function headerLinks({ site, signedIn, studio }: { site: NavItem[]; signedIn: boolean; studio: boolean }): NavItem[] {
  if (studio) return [{ label: 'View site', href: '/' }];
  if (!signedIn || site.some((l) => l.href === libraryHref)) return site;
  return [...site, LIBRARY];
}

export const accountLinks = (staff: boolean): NavItem[] => [
  LIBRARY,
  ...(staff ? [{ label: 'Studio', href: studioHref }] : []),
  { label: 'Settings', href: settingsHref },
];
