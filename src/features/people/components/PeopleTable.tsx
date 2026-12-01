'use client';
// Studio > People list. Client: DataTable takes cell functions. A contact without an account
// (newsletter only) has nothing to manage.
import { ButtonLink } from '@/components/ui/links';
import { DataTable } from '@/components/ui/mds';
import type { PersonRow } from '../api/people';
import { studioPersonHref } from '../paths';

export function PeopleTable({ rows, locale }: { rows: PersonRow[]; locale: string }) {
  return (
    <DataTable<PersonRow>
      label="People"
      rows={rows}
      rowKey={(r) => r.email}
      empty="No people yet."
      columns={[
        { key: 'name', header: 'Name', cell: (r) => r.displayName ?? '', sortValue: (r) => r.displayName ?? '' },
        { key: 'email', header: 'Email', cell: (r) => r.email, sortValue: (r) => r.email },
        { key: 'added', header: 'Added', cell: (r) => r.addedAt.toLocaleDateString(locale), sortValue: (r) => r.addedAt.getTime() },
        {
          key: 'manage',
          header: '',
          cell: (r) =>
            r.profileId ? (
              <ButtonLink href={studioPersonHref(r.profileId)} variant="secondary" size="sm">
                Manage
              </ButtonLink>
            ) : null,
        },
      ]}
    />
  );
}
