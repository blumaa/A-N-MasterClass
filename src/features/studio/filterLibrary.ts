// Filter of the Content library list. Runs in the browser: the list stays while items open beside it.
import { wordMatcher, type ContentFilter } from '@/lib/content/search';
import type { LibraryItem } from './api/library';
import type { LibraryKind } from './contentKinds';

export type LibraryFilter = ContentFilter<LibraryKind>;

export function filterLibrary(items: LibraryItem[], { kind, tag, query }: LibraryFilter): LibraryItem[] {
  const hasWords = wordMatcher(query);
  return items.filter((i) => (!kind || i.kind === kind) && (!tag || i.tags.includes(tag)) && hasWords(i.words));
}
