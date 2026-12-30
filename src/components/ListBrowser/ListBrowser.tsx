'use client';
// The list of a Studio area (G61): create button, search, rows; several kinds of things = one section at a time.
// Same behaviour as the Content library. Sits in a ListDetail list; server components build the rows.
import { usePathname } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import { LibrarySearch } from '@/components/LibrarySearch/LibrarySearch';
import { LinkRow } from '@/components/ui/links';
import { EmptyState, ListGroup, ListItem, Stack } from '@/components/ui/mds';
import { matching, startView, viewAt } from './listView';
import { NothingMatches, SectionSwitch } from './SectionSwitch';
import { useOpenRowInSight } from './useOpenRowInSight';

type RowText = {
  title: string;
  description?: string;
  /** More words the search finds; not shown. */
  words?: string;
  /** Read-only facts at the end of the row. */
  trailing?: ReactNode;
};
/** No `href`: nothing to open, `key` names the row. */
export type ListRow = RowText & ({ href: string; key?: undefined } | { href?: undefined; key: string });

export type ListSection = {
  value: string;
  label: string;
  /** Create button. */
  action?: ReactNode;
  rows: readonly ListRow[];
  empty: { title: string; description: string };
};

type Props = {
  /** Name of the search for screen readers. */
  label: string;
  sections: readonly ListSection[];
};

const Row = ({ row: { title, description, trailing, ...row } }: { row: ListRow }) =>
  row.href === undefined ? (
    <ListItem title={title} description={description} trailing={trailing} />
  ) : (
    <LinkRow pane href={row.href} title={title} description={description} trailing={trailing} />
  );

export function ListBrowser({ label, sections }: Props) {
  const path = usePathname();
  const [last, setView] = useState(() => startView(path, sections));
  // State from the previous address: corrected before anything shows (react.dev, "Storing information from previous renders").
  const view = viewAt(last, path, sections);
  if (view !== last) setView(view);
  const listRef = useOpenRowInSight(path);

  const counted = sections.map((s) => ({ ...s, matches: matching(s.rows, view.query) })).map((s) => ({ ...s, found: s.matches.length }));
  const section = counted.find((s) => s.value === view.section) ?? counted[0];
  if (!section) return null;
  return (
    <Stack gap="loose">
      {counted.length > 1 ? (
        <SectionSwitch sections={counted} value={section.value} onChange={(value) => setView((v) => ({ ...v, section: value }))} />
      ) : null}
      {section.action ? <div key={section.value}>{section.action}</div> : null}
      {sections.some((s) => s.rows.length > 0) ? (
        <LibrarySearch
          key={view.resets}
          action={path}
          label={label}
          filter={{ kind: null, query: view.query, tag: null }}
          kinds={[]}
          kindLabels={{}}
          tags={[]}
          onFilter={({ query }) => setView((v) => ({ ...v, query }))}
        />
      ) : null}
      <div ref={listRef}>
        {section.rows.length === 0 ? (
          <EmptyState {...section.empty} />
        ) : section.found === 0 ? (
          <NothingMatches sections={counted} />
        ) : (
          <ListGroup aria-label={section.label}>
            {section.matches.map((row) => (
              <Row key={row.href ?? row.key} row={row} />
            ))}
          </ListGroup>
        )}
      </div>
    </Stack>
  );
}
