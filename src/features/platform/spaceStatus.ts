// Display names for space statuses, shared by the spaces table and the status select.
import type { SpaceStatus } from '@/lib/data/types';

export const SPACE_STATUS_LABELS: Record<SpaceStatus, string> = {
  draft: 'Draft',
  live: 'Live',
  archived: 'Hidden',
};

export const SPACE_STATUS_TONES = { draft: 'warning', live: 'success', archived: 'neutral' } as const satisfies Record<SpaceStatus, string>;

/** What each status means to visitors. */
export const SPACE_STATUS_HINTS: Record<SpaceStatus, string> = {
  draft: 'Being built. Only its admins, helpers and the platform owner see the site.',
  live: 'Open to everyone.',
  archived: 'Hidden from visitors. People who bought, its admins and helpers still open it.',
};
