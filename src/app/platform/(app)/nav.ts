// Platform side nav SSOT (G1).
import type { NavItem } from '@/lib/data/types';
import { platformOrganizationsHref, platformPeopleHref, platformSpacesHref } from '@/lib/platformPaths';

export const PLATFORM_NAV: NavItem[] = [
  { href: platformOrganizationsHref, label: 'Organizations' },
  { href: platformSpacesHref, label: 'Spaces' },
  { href: platformPeopleHref, label: 'People' },
];
