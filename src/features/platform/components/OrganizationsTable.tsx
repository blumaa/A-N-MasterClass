'use client';
// Platform > Organizations list (G45). Client: DataTable takes cell functions.
import { AppLink } from '@/components/ui/links';
import { Badge, DataTable, Text } from '@/components/ui/mds';
import { platformOrganizationHref } from '@/lib/platformPaths';
import type { OrganizationRow } from '../api/organizations';

export function OrganizationsTable({ organizations }: { organizations: OrganizationRow[] }) {
  return (
    <DataTable<OrganizationRow>
      label="Organizations"
      rows={organizations}
      rowKey={({ space }) => space.id}
      empty="No organizations yet."
      columns={[
        {
          key: 'name',
          header: 'Name',
          cell: ({ space }) => <AppLink href={platformOrganizationHref(space.slug)}>{space.name}</AppLink>,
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
