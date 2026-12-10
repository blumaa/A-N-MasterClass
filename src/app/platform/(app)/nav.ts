// Platform side nav SSOT (G1): super admin runs every space and platform people; a creator runs own spaces.
import type { PlatformRole } from '@/lib/data/types';
import { platformPeopleHref, platformSpacesHref } from '@/lib/platformPaths';

export type PlatformNavItem = { href: string; label: string };

export const platformNav = (role: PlatformRole): PlatformNavItem[] =>
  role === 'admin'
    ? [
        { href: platformSpacesHref, label: 'Spaces' },
        { href: platformPeopleHref, label: 'People' },
      ]
    : [{ href: platformSpacesHref, label: 'Your spaces' }];
