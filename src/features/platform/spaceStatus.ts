// Display names for space statuses, shared by the spaces table and the status select.
import type { SpaceStatus } from '@/lib/data/types';

export const SPACE_STATUS_LABELS: Record<SpaceStatus, string> = {
  draft: 'Draft',
  live: 'Live',
  archived: 'Archived',
};

export const SPACE_STATUS_TONES = { draft: 'warning', live: 'success', archived: 'neutral' } as const satisfies Record<SpaceStatus, string>;

/** What each status means to visitors. */
export const SPACE_STATUS_HINTS: Record<SpaceStatus, string> = {
  draft: 'Being built. Only the owner, staff and platform admins see the site.',
  live: 'Open to everyone.',
  archived: 'Closed to the public. Owner, staff and platform admins still see it.',
};
