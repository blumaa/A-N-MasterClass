'use client';
// Studio > Content library: files, steps or lessons, one at a time. Drop files, find, play, open.
import { LibrarySearch } from '@/components/LibrarySearch/LibrarySearch';
import { NothingMatches, SectionSwitch } from '@/components/ListBrowser/SectionSwitch';
import { useOpenRowInSight } from '@/components/ListBrowser/useOpenRowInSight';
import { AppLink } from '@/components/ui/links';
import { Badge, EmptyState, Heading, Inline, ListGroup, Stack, Text } from '@/components/ui/mds';
import { CONTENT_TYPES, RESOURCE_KINDS, type ContentType } from '@/lib/data/types';
import { libraryHref } from '@/lib/routes';
import type { Library, LibraryItem, MemberSwitch } from '../api/library';
import { LIBRARY_KIND_LABELS, LIBRARY_SECTIONS } from '../contentKinds';
import { filterLibrary } from '../filterLibrary';
import { studioLibraryHref } from '../paths';
import { useLibraryView } from '../useLibraryView';
import { CommandForm } from './CommandForm';
import { LibraryRow } from './LibraryRow';
import { NewContent } from './NewContent';

function MemberLibrary({ on }: MemberSwitch) {
  return (
    <Stack gap="tight">
      <Inline gap="tight" wrap>
        <Heading level={2} variant="subtitle">
          Member library
        </Heading>
        <Badge tone={on ? 'success' : 'neutral'}>{on ? 'On' : 'Off'}</Badge>
      </Inline>
      <Text tone="muted">
        {on
          ? 'Members of your space can search everything marked "Show in library". Open a piece of content to change its mark.'
          : 'A page where members of your space search the content you pick. Nothing shows until you turn it on.'}
      </Text>
      <Inline gap="tight" wrap>
        <CommandForm inline fields={{ op: 'switchMemberLibrary', on: String(!on) }} submit={on ? 'Turn off' : 'Turn on'} />
        {on ? <AppLink href={libraryHref}>See it as members do</AppLink> : null}
      </Inline>
    </Stack>
  );
}

const EMPTY: Record<ContentType, { title: string; description: string }> = {
  resources: { title: 'No files yet', description: 'Drop your first files above, or start with a text, video or link.' },
  steps: { title: 'No steps yet', description: 'A step is a page built from your files. Press "New step".' },
  lessons: { title: 'No lessons yet', description: 'A lesson is a group of steps. Press "New lesson".' },
};

const counted = (found: Record<ContentType, LibraryItem[]>) =>
  CONTENT_TYPES.map((value) => ({ value, label: LIBRARY_SECTIONS[value].label, found: found[value].length }));

type ItemsProps = { section: ContentType; none: boolean; found: Record<ContentType, LibraryItem[]> };

function Items({ section, none, found }: ItemsProps) {
  if (none) return <EmptyState {...EMPTY[section]} />;
  if (found[section].length === 0) return <NothingMatches sections={counted(found)} />;
  return (
    <ListGroup aria-label={LIBRARY_SECTIONS[section].label}>
      {found[section].map((i) => (
        <LibraryRow key={i.id} item={i} />
      ))}
    </ListGroup>
  );
}

export function LibraryBrowser({ library: { items, tags, memberSwitch } }: { library: Library }) {
  const { view, setSection, setFilter } = useLibraryView(items);
  const { section, filter } = view;
  const listRef = useOpenRowInSight(view.path);
  const files = section === 'resources';
  const found = filterLibrary(items, filter);
  return (
    <Stack gap="loose">
      <SectionSwitch sections={counted(found)} value={section} onChange={setSection} />
      <NewContent section={section} />
      {items.length === 0 ? null : (
        <LibrarySearch
          key={view.resets}
          action={studioLibraryHref}
          label="Search your library"
          filter={filter}
          kinds={files ? RESOURCE_KINDS : []}
          kindLabels={LIBRARY_KIND_LABELS}
          tags={files ? tags : []}
          onFilter={(f) => setFilter(files ? f : { ...filter, query: f.query })}
        />
      )}
      <div ref={listRef}>
        <Items section={section} none={!items.some((i) => i.type === section)} found={found} />
      </div>
      {files && memberSwitch ? <MemberLibrary on={memberSwitch.on} /> : null}
    </Stack>
  );
}
