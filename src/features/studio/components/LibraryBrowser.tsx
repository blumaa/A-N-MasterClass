'use client';
// Studio > Content library: drop files, find, play, open. New texts, videos, links, steps and lessons: NewContent.
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { LibrarySearch } from '@/components/LibrarySearch/LibrarySearch';
import { AppLink } from '@/components/ui/links';
import { Badge, EmptyState, Heading, Inline, ListGroup, Stack, Text } from '@/components/ui/mds';
import { contentFilterOf } from '@/lib/content/search';
import { libraryHref } from '@/lib/routes';
import type { Library, LibraryItem, MemberSwitch } from '../api/library';
import { LIBRARY_KINDS, LIBRARY_KIND_LABELS } from '../contentKinds';
import { filterLibrary } from '../filterLibrary';
import { studioLibraryHref } from '../paths';
import { CommandForm } from './CommandForm';
import { LibraryRow } from './LibraryRow';
import { LibraryUpload } from './LibraryUpload';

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

function Items({ all, found }: { all: LibraryItem[]; found: LibraryItem[] }) {
  if (all.length === 0) return <EmptyState title="Your library is empty" description='Drop your first files above, or press "New" for a text, video or link.' />;
  if (found.length === 0) return <EmptyState title="Nothing matches" description="Try another word, type or tag." />;
  return (
    <ListGroup aria-label="Content">
      {found.map((i) => (
        <LibraryRow key={`${i.type}-${i.id}`} item={i} />
      ))}
    </ListGroup>
  );
}

export function LibraryBrowser({ library: { items, tags, memberSwitch } }: { library: Library }) {
  // The address only starts the search (?q=): items open under other addresses while the search stays.
  const address = useSearchParams();
  const [filter, setFilter] = useState(() => contentFilterOf(Object.fromEntries(address), LIBRARY_KINDS));
  return (
    <Stack gap="loose">
      <LibraryUpload />
      {items.length === 0 ? null : (
        <LibrarySearch
          action={studioLibraryHref}
          label="Search your library"
          filter={filter}
          kinds={LIBRARY_KINDS}
          kindLabels={LIBRARY_KIND_LABELS}
          tags={tags}
          onFilter={setFilter}
        />
      )}
      <Items all={items} found={filterLibrary(items, filter)} />
      {memberSwitch ? <MemberLibrary on={memberSwitch.on} /> : null}
    </Stack>
  );
}
