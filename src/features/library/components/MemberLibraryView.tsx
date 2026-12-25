// Member library screens (G39): the searchable list, and the note for people outside the space.
import { LibrarySearch } from '@/components/LibrarySearch/LibrarySearch';
import { ButtonLink, LinkRow } from '@/components/ui/links';
import { Badge, EmptyState, ListGroup, Stack } from '@/components/ui/mds';
import { RESOURCE_KINDS } from '@/lib/data/types';
import { RESOURCE_KIND_LABELS } from '@/lib/labels';
import { signInHref, spaceOffersHref } from '@/lib/routes';
import type { MemberFilter, MemberLibrary } from '../api/memberLibrary';
import { libraryHref, libraryItemHref } from '../paths';

type Open = Extract<MemberLibrary, { state: 'open' }>;

export function MemberLibraryView({ library, filter }: { library: Open; filter: MemberFilter }) {
  if (library.empty) return <EmptyState title="Nothing here yet" description="New content shows up here." />;
  return (
    <Stack gap="loose">
      <LibrarySearch
        action={libraryHref}
        label="Search the library"
        filter={filter}
        kinds={RESOURCE_KINDS}
        kindLabels={RESOURCE_KIND_LABELS}
        tags={library.tags}
      />
      {library.items.length === 0 ? (
        <EmptyState title="Nothing matches" description="Try another word, type or tag." />
      ) : (
        <ListGroup aria-label="Library">
          {library.items.map((r) => (
            <LinkRow
              key={r.id}
              href={libraryItemHref(r.id)}
              title={r.title}
              description={r.tags.join(' · ')}
              trailing={<Badge tone="neutral">{RESOURCE_KIND_LABELS[r.kind]}</Badge>}
            />
          ))}
        </ListGroup>
      )}
    </Stack>
  );
}

export function LibraryClosed({ spaceName, signedIn }: { spaceName: string; signedIn: boolean }) {
  return (
    <EmptyState
      title="For members only"
      description={`Join or buy anything from ${spaceName} and the library opens for you.`}
      action={
        <Stack gap="tight">
          <ButtonLink href={spaceOffersHref}>See what is on offer</ButtonLink>
          {signedIn ? null : (
            <ButtonLink href={signInHref} variant="secondary">
              Sign in
            </ButtonLink>
          )}
        </Stack>
      }
    />
  );
}
