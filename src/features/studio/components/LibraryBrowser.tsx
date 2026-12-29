// Studio > Content library: search, filter by type and tag, make new.
import { PublishStatusBadge } from '@/components/PublishStatusBadge/PublishStatusBadge';
import { ChoiceSelect } from '@/components/fields/fields';
import { LibrarySearch } from '@/components/LibrarySearch/LibrarySearch';
import { AppLink, LinkRow } from '@/components/ui/links';
import { Badge, EmptyState, Field, Heading, Inline, Input, ListGroup, Stack, Text } from '@/components/ui/mds';
import { RESOURCE_TITLE_MAX } from '@/lib/data/types';
import { libraryHref } from '@/lib/routes';
import type { Library, LibraryFilter, LibraryItem, MemberSwitch } from '../api/library';
import { LIBRARY_KINDS, LIBRARY_KIND_LABELS } from '../contentKinds';
import { studioContentHref, studioLibraryHref } from '../paths';
import { CommandForm } from './CommandForm';

const usesText = (uses: number): string => (uses === 0 ? 'Not used' : `Used in ${uses} ${uses === 1 ? 'place' : 'places'}`);
const describe = (i: LibraryItem): string => [usesText(i.uses), ...i.tags].join(' · ');

function MemberLibrary({ on }: MemberSwitch) {
  return (
    <Stack gap="tight">
      <Inline gap="tight">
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
      <Inline gap="tight">
        <CommandForm inline fields={{ op: 'switchMemberLibrary', on: String(!on) }} submit={on ? 'Turn off' : 'Turn on'} />
        {on ? <AppLink href={libraryHref}>See it as members do</AppLink> : null}
      </Inline>
    </Stack>
  );
}

function Items({ library }: { library: Library }) {
  if (library.empty) return <EmptyState title="Your library is empty" description="Make your first piece of content above." />;
  if (library.items.length === 0) return <EmptyState title="Nothing matches" description="Try another word, type or tag." />;
  return (
    <ListGroup aria-label="Content">
      {library.items.map((i) => (
        <LinkRow
          key={`${i.type}-${i.id}`}
          href={studioContentHref(i.type, i.id)}
          title={i.title}
          description={describe(i)}
          trailing={
            <Inline gap="tight">
              {i.shown ? <Badge tone="success">In member library</Badge> : null}
              {i.status ? <PublishStatusBadge status={i.status} /> : null}
              <Badge tone="neutral">{LIBRARY_KIND_LABELS[i.kind]}</Badge>
            </Inline>
          }
        />
      ))}
    </ListGroup>
  );
}

function MakeNew() {
  return (
    <Stack gap="base">
      <Heading level={2} variant="subtitle">
        Make new
      </Heading>
      <CommandForm inline fields={{ op: 'createItem' }} submit="Create" variant="primary">
        <ChoiceSelect name="kind" label="Type" value="text" options={LIBRARY_KINDS} labels={LIBRARY_KIND_LABELS} />
        <Field label="Name">
          <Input name="title" maxLength={RESOURCE_TITLE_MAX} required />
        </Field>
      </CommandForm>
    </Stack>
  );
}

export function LibraryBrowser({ library, filter }: { library: Library; filter: LibraryFilter }) {
  return (
    <Stack gap="loose">
      {library.memberSwitch ? <MemberLibrary on={library.memberSwitch.on} /> : null}
      <MakeNew />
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
    </Stack>
  );
}
