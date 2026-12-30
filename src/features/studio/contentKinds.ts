// Display names of the content kinds, shared by badges, filters and "Make new" selects.
import { CONTENT_TYPES, RESOURCE_KINDS, type ContentType } from '@/lib/data/types';
import { RESOURCE_KIND_LABELS } from '@/lib/labels';

/** Every kind of thing in the library: the six resource kinds plus the two things built from them. */
export const LIBRARY_KINDS = [...RESOURCE_KINDS, 'step', 'lesson'] as const;
export type LibraryKind = (typeof LIBRARY_KINDS)[number];

export const LIBRARY_KIND_LABELS: Record<LibraryKind, string> = { ...RESOURCE_KIND_LABELS, step: 'Step', lesson: 'Lesson' };

/** Icon names (see Icons). */
export const LIBRARY_KIND_ICONS: Record<LibraryKind, string> = {
  picture: 'image',
  video: 'video',
  audio: 'audio',
  document: 'document',
  text: 'text',
  link: 'link',
  step: 'step',
  lesson: 'lesson',
};

/** The library shows one of these at a time. `one`: a single thing of it. */
export const LIBRARY_SECTIONS: Record<ContentType, { label: string; one: string }> = {
  resources: { label: 'Files', one: 'file' },
  steps: { label: 'Steps', one: 'step' },
  lessons: { label: 'Lessons', one: 'lesson' },
};

export const isContentType = (value: string): value is ContentType => (CONTENT_TYPES as readonly string[]).includes(value);
