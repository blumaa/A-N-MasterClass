'use client';
// Platform > spaces list. Client: DataTable takes cell functions. Needs domain = no address yet.
import { AppLink } from '@/components/ui/links';
import { Badge, DataTable, Inline } from '@/components/ui/mds';
import type { SpaceLink } from '../api/addresses';
import { platformSpaceHref } from '@/lib/platformPaths';
import { SPACE_STATUS_LABELS } from '../spaceStatus';

export function SpacesTable({ spaces }: { spaces: SpaceLink[] }) {
  return (
    <DataTable<SpaceLink>
      label="Spaces"
      rows={spaces}
      rowKey={({ space }) => space.id}
      empty="No spaces yet."
      columns={[
        { key: 'name', header: 'Name', cell: ({ space }) => <AppLink href={platformSpaceHref(space.slug)}>{space.name}</AppLink>, sortValue: ({ space }) => space.name },
        { key: 'slug', header: 'Address', cell: ({ space }) => space.slug, sortValue: ({ space }) => space.slug },
        {
          key: 'status',
          header: 'Status',
          cell: ({ space, address }) => (
            <Inline gap="tight">
              <span>{SPACE_STATUS_LABELS[space.status]}</span>
              {space.isTest ? <Badge tone="warning">Test</Badge> : null}
              {address ? null : <Badge tone="danger">Needs domain</Badge>}
            </Inline>
          ),
          sortValue: ({ space }) => space.status,
        },
      ]}
    />
  );
}
