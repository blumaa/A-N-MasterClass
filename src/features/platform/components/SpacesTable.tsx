'use client';
// Platform > Spaces list (G1). Client: DataTable takes cell functions. Needs domain = no address yet.
import { AppLink } from '@/components/ui/links';
import { Badge, DataTable, Inline, Text } from '@/components/ui/mds';
import { platformSpaceHref } from '@/lib/platformPaths';
import type { PlatformSpaceRow } from '../api/spaces';
import { SPACE_STATUS_LABELS, SPACE_STATUS_TONES } from '../spaceStatus';

export function SpacesTable({ spaces }: { spaces: PlatformSpaceRow[] }) {
  return (
    <DataTable<PlatformSpaceRow>
      label="Spaces"
      rows={spaces}
      rowKey={({ space }) => space.id}
      empty="No spaces yet."
      columns={[
        {
          key: 'name',
          header: 'Name',
          cell: ({ space }) => (
            <Inline gap="tight">
              <AppLink href={platformSpaceHref(space.slug)}>{space.name}</AppLink>
              {space.isTest ? <Badge tone="neutral">Test</Badge> : null}
            </Inline>
          ),
          sortValue: ({ space }) => space.name,
        },
        { key: 'owners', header: 'Owner', cell: ({ owners }) => owners.join(', ') || '—', sortValue: ({ owners }) => owners[0] },
        {
          key: 'address',
          header: 'Address',
          cell: ({ address }) =>
            address ? (
              <Text variant="note">{address.replace(/^https?:\/\//, '')}</Text>
            ) : (
              <Badge tone="danger">Needs domain</Badge>
            ),
          sortValue: ({ address }) => address,
        },
        {
          key: 'status',
          header: 'Status',
          cell: ({ space }) => <Badge tone={SPACE_STATUS_TONES[space.status]}>{SPACE_STATUS_LABELS[space.status]}</Badge>,
          sortValue: ({ space }) => space.status,
        },
      ]}
    />
  );
}
