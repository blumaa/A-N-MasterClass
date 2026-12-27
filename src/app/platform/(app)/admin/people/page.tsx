// Platform > People (G1): platform admins, how far each got signing in.
import type { Metadata } from 'next';
import { PageHeader } from '@/components/PageHeader/PageHeader';
import { platformPeople } from '@/features/platform/api/people';
import { AddPersonDialog } from '@/features/platform/components/AddPersonDialog';
import { PeopleTable } from '@/features/platform/components/PeopleTable';
import { getRepo } from '@/lib/data/getRepo';
import { requirePlatformAdmin } from '../../guard';

export const metadata: Metadata = { title: 'People' };

export default async function PlatformPeoplePage() {
  const { id } = await requirePlatformAdmin();
  const people = await platformPeople(getRepo(), new Date());
  return (
    <>
      <PageHeader
        title="People"
        description="Platform admins: they see every space and can change anything. Use a row's menu to copy a new sign-in link when someone has not signed in or forgot their password."
        actions={<AddPersonDialog />}
      />
      <PeopleTable people={people} viewerId={id} />
    </>
  );
}
