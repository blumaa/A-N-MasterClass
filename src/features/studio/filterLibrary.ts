// Filter of the Content library list. Runs in the browser: the list stays while items open beside it.
import { wordMatcher, type ContentFilter } from '@/lib/content/search';
import type { ContentType, ResourceKind } from '@/lib/data/types';
import type { LibraryItem } from './api/library';

/** Words count for every section; type and tag only for files (steps and lessons have none). */
export type LibraryFilter = ContentFilter<ResourceKind>;
export const NO_FILTER: LibraryFilter = { kind: null, query: '', tag: null };

export function filterLibrary(items: LibraryItem[], { kind, tag, query }: LibraryFilter): Record<ContentType, LibraryItem[]> {
  const hasWords = wordMatcher(query);
  const found = items.filter((i) => hasWords(i.words));
  const of = (type: ContentType) => found.filter((i) => i.type === type);
  return {
    resources: of('resources').filter((i) => (!kind || i.kind === kind) && (!tag || i.tags.includes(tag))),
    steps: of('steps'),
    lessons: of('lessons'),
  };
}
