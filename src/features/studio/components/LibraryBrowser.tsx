// Studio > Content library: search, filter by type and tag, make new.
import { PublishStatusBadge } from '@/components/PublishStatusBadge/PublishStatusBadge';
import { ChoiceSelect } from '@/components/fields/fields';
import { LinkRow } from '@/components/ui/links';
import { Badge, Button, EmptyState, Field, Heading, Inline, Input, ListGroup, Select, Stack } from '@/components/ui/mds';
import { RESOURCE_TITLE_MAX } from '@/lib/data/types';
import type { Library, LibraryFilter, LibraryItem } from '../api/library';
import { LIBRARY_KINDS, LIBRARY_KIND_LABELS } from '../contentKinds';
import { studioContentHref, studioLibraryHref } from '../paths';
import { CommandForm } from './CommandForm';
import styles from './Curriculum.module.css';

const usesText = (uses: number): string => (uses === 0 ? 'Not used' : `Used in ${uses} ${uses === 1 ? 'place' : 'places'}`);
const describe = (i: LibraryItem): string => [usesText(i.uses), ...i.tags].join(' · ');

function FilterForm({ filter, tags }: { filter: LibraryFilter; tags: string[] }) {
  return (
    <form method="get" action={studioLibraryHref} role="search" aria-label="Search your library">
      <div className={styles.filter}>
        <Field label="Search">
          <Input type="search" name="q" defaultValue={filter.query} />
        </Field>
        <Field label="Show">
          <Select name="type" defaultValue={filter.kind ?? ''}>
            <option value="">Everything</option>
            {LIBRARY_KINDS.map((k) => (
              <option key={k} value={k}>
                {LIBRARY_KIND_LABELS[k]}
              </option>
            ))}
          </Select>
        </Field>
        {tags.length > 0 ? (
          <Field label="Tag">
            <Select name="tag" defaultValue={filter.tag ?? ''}>
              <option value="">Any tag</option>
              {tags.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </Select>
          </Field>
        ) : null}
        <Button type="submit" variant="secondary">
          Search
        </Button>
      </div>
    </form>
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
      <MakeNew />
      {library.empty ? null : <FilterForm filter={filter} tags={library.tags} />}
      <Items library={library} />
    </Stack>
  );
}
