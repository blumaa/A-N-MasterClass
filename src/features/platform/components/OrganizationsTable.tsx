'use client';
// Platform > Organizations list (G45). Client: RecordTable takes cell functions.
import { RecordTable } from '@/components/RecordTable/RecordTable';
import { AppLink } from '@/components/ui/links';
import { Badge, Text } from '@/components/ui/mds';
import { platformOrganizationHref } from '@/lib/platformPaths';
import type { OrganizationRow } from '../api/organizations';

export function OrganizationsTable({ organizations }: { organizations: OrganizationRow[] }) {
  return (
    <RecordTable<OrganizationRow>
      label="Organizations"
      rows={organizations}
      rowKey={({ space }) => space.id}
      empty="No organizations yet."
      columns={[
        {
          key: 'name',
          header: 'Name',
          cell: ({ space, closed }) => (
            <>
              <AppLink href={platformOrganizationHref(space.slug)}>{space.name}</AppLink> {closed ? <Badge tone="neutral">Closed</Badge> : null}
            </>
          ),
          sortValue: ({ space }) => space.name,
        },
        { key: 'spaces', header: 'Spaces', cell: ({ spaces }) => spaces.map((s) => s.name).join(', ') || '—', sortValue: ({ spaces }) => spaces.length },
        {
          key: 'address',
          header: 'Address',
          cell: ({ address }) => (address ? <Text variant="note">{new URL(address).host}</Text> : <Badge tone="danger">Needs web address</Badge>),
          sortValue: ({ address }) => address,
        },
      ]}
    />
  );
}
