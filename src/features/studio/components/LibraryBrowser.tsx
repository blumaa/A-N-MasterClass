// Studio > Content library: drop files, find, play, open. New texts, videos, links, steps and lessons: NewContent.
import { LibrarySearch } from '@/components/LibrarySearch/LibrarySearch';
import { AppLink } from '@/components/ui/links';
import { Badge, EmptyState, Heading, Inline, ListGroup, Stack, Text } from '@/components/ui/mds';
import { libraryHref } from '@/lib/routes';
import type { Library, LibraryFilter, MemberSwitch } from '../api/library';
import { LIBRARY_KINDS, LIBRARY_KIND_LABELS } from '../contentKinds';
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

function Items({ library }: { library: Library }) {
  if (library.empty) return <EmptyState title="Your library is empty" description='Drop your first files above, or press "New" for a text, video or link.' />;
  if (library.items.length === 0) return <EmptyState title="Nothing matches" description="Try another word, type or tag." />;
  return (
    <ListGroup aria-label="Content">
      {library.items.map((i) => (
        <LibraryRow key={`${i.type}-${i.id}`} item={i} />
      ))}
    </ListGroup>
  );
}

export function LibraryBrowser({ library, filter }: { library: Library; filter: LibraryFilter }) {
  return (
    <Stack gap="loose">
      <LibraryUpload />
      {library.empty ? null : (
        <LibrarySearch
          action={studioLibraryHref}
          label="Search your library"
          filter={filter}
          kinds={LIBRARY_KINDS}
          kindLabels={LIBRARY_KIND_LABELS}
          tags={library.tags}
        />
      )}
      <Items library={library} />
      {library.memberSwitch ? <MemberLibrary on={library.memberSwitch.on} /> : null}
    </Stack>
  );
}
