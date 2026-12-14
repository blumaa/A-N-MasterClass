// Display names for block kinds, shared by the block badge and the "Block type" select.
import type { PartKind } from '@/lib/data/types';

export const PART_KIND_LABELS: Record<PartKind, string> = {
  video: 'Video',
  text: 'Text',
  download: 'Download',
  image: 'Image',
  embed: 'Embed',
  quiz: 'Quiz',
};

/** Kinds offered by "Add block": each has an editor (PartEditor) and a player view (StepParts). Embed has neither yet. */
export const ADDABLE_PART_KINDS = ['video', 'text', 'image', 'download', 'quiz'] as const satisfies readonly PartKind[];
