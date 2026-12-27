// Platform side nav SSOT (G1).
import type { NavItem } from '@/lib/data/types';
import { platformPeopleHref, platformSpacesHref } from '@/lib/platformPaths';

export const PLATFORM_NAV: NavItem[] = [
  { href: platformSpacesHref, label: 'Spaces' },
  { href: platformPeopleHref, label: 'People' },
];
