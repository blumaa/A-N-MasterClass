'use client';
// Platform > Spaces list (G1). Client: RecordTable takes cell functions. Needs web address = nobody can open it yet.
import { RecordTable } from '@/components/RecordTable/RecordTable';
import { AppLink } from '@/components/ui/links';
import { Badge, Inline, Text } from '@/components/ui/mds';
import { platformSpaceHref } from '@/lib/platformPaths';
import type { PlatformSpaceRow } from '../api/spaces';
import { SPACE_STATUS_LABELS, SPACE_STATUS_TONES } from '../spaceStatus';

export function SpacesTable({ spaces }: { spaces: PlatformSpaceRow[] }) {
  return (
    <RecordTable<PlatformSpaceRow>
      label="Spaces"
      rows={spaces}
      rowKey={({ space }) => space.id}
      empty="No spaces yet."
      columns={[
        {
          key: 'name',
          header: 'Name',
          cell: ({ space }) => (
            <Inline gap="tight" wrap>
              <AppLink href={platformSpaceHref(space.slug)}>{space.name}</AppLink>
              {space.isTest ? <Badge tone="neutral">Test</Badge> : null}
            </Inline>
          ),
          sortValue: ({ space }) => space.name,
        },
        { key: 'organization', header: 'Organization', cell: ({ organization }) => organization, sortValue: ({ organization }) => organization },
        { key: 'owners', header: 'Admins', cell: ({ owners }) => owners.join(', ') || '—', sortValue: ({ owners }) => owners[0] },
        {
          key: 'address',
          header: 'Address',
          cell: ({ address }) =>
            address ? (
              <Text variant="note">{address.replace(/^https?:\/\//, '')}</Text>
            ) : (
              <Badge tone="danger">Needs web address</Badge>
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
