// Display names of the content kinds, shared by badges, filters and "Make new" selects.
import { CONTENT_TYPES, RESOURCE_KINDS, type ContentType, type ResourceKind } from '@/lib/data/types';

export const RESOURCE_KIND_LABELS: Record<ResourceKind, string> = {
  text: 'Text',
  video: 'Video',
  picture: 'Picture',
  document: 'Document',
  audio: 'Audio',
  link: 'Link',
};

/** One library filter: the six resource kinds plus the two things built from them. */
export const LIBRARY_KINDS = [...RESOURCE_KINDS, 'step', 'lesson'] as const;
export type LibraryKind = (typeof LIBRARY_KINDS)[number];

export const LIBRARY_KIND_LABELS: Record<LibraryKind, string> = { ...RESOURCE_KIND_LABELS, step: 'Step', lesson: 'Lesson' };

export const isLibraryKind = (value: string): value is LibraryKind => (LIBRARY_KINDS as readonly string[]).includes(value);
export const isContentType = (value: string): value is ContentType => (CONTENT_TYPES as readonly string[]).includes(value);
