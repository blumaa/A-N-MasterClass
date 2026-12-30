// What the Content library list shows: one section (files, steps, lessons) and a search. Pure; state: useLibraryView.
import { contentFilterOf } from '@/lib/content/search';
import { CONTENT_TYPES, RESOURCE_KINDS, type ContentType } from '@/lib/data/types';
import type { LibraryItem } from './api/library';
import { filterLibrary, NO_FILTER, type LibraryFilter } from './filterLibrary';
import { studioContentHref } from './paths';

export type LibraryView = {
  /** Address this view was made for. */
  path: string;
  section: ContentType;
  filter: LibraryFilter;
  /** Goes up when the search is emptied by the app: the search form starts again. */
  resets: number;
};

const sectionOf = (path: string): ContentType | undefined => CONTENT_TYPES.find((type) => path.startsWith(studioContentHref(type, '')));

/** First view: section of the open item, search of the address (?q=&type=&tag=). */
export const startView = (path: string, query: Record<string, string>): LibraryView => ({
  path,
  section: sectionOf(path) ?? 'resources',
  filter: contentFilterOf(query, RESOURCE_KINDS),
  resets: 0,
});

/** After another item opened: its section shows, and a search that hides it is emptied. */
export function viewAt(view: LibraryView, path: string, items: LibraryItem[]): LibraryView {
  if (view.path === path) return view;
  const next = { ...view, path, section: sectionOf(path) ?? view.section };
  const open = items.find((i) => studioContentHref(i.type, i.id) === path);
  if (!open || filterLibrary(items, view.filter)[open.type].includes(open)) return next;
  return { ...next, filter: NO_FILTER, resets: view.resets + 1 };
}
