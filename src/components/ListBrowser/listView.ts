// What a Studio list shows: one section and a search. Pure; state: useListView.
import { isAtOrUnder } from '@/components/ui/links';
import { wordMatcher } from '@/lib/content/search';
import type { ListRow, ListSection } from './ListBrowser';

export type ListView = {
  /** Address this view was made for. */
  path: string;
  section: string | undefined;
  query: string;
  /** Goes up when the search is emptied by the app: the search form starts again. */
  resets: number;
};

const textOf = ({ title, description, words }: ListRow): string => [title, description, words].filter(Boolean).join(' ');

export function matching(rows: readonly ListRow[], query: string): ListRow[] {
  const matches = wordMatcher(query);
  return rows.filter((row) => matches(textOf(row)));
}

const isOpen = (path: string, { href }: ListRow): boolean => href !== undefined && isAtOrUnder(path, href);

/** After another item opened: its section shows, and a search that hides it is emptied. */
export function viewAt(view: ListView, path: string, sections: readonly ListSection[]): ListView {
  if (view.path === path) return view;
  const next = { ...view, path };
  for (const { value, rows } of sections) {
    const open = rows.find((row) => isOpen(path, row));
    if (!open) continue;
    const hidden = matching([open], view.query).length === 0;
    return { ...next, section: value, ...(hidden ? { query: '', resets: view.resets + 1 } : {}) };
  }
  return next;
}

export const startView = (path: string, sections: readonly ListSection[]): ListView =>
  viewAt({ path: '', section: sections[0]?.value, query: '', resets: 0 }, path, sections);
