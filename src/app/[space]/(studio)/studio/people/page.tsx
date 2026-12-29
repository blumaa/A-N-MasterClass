// Studio > People: contacts, add a person with an offer (customers.manage).
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { DialogButton } from '@/components/Dialog/DialogButton';
import { Stack } from '@/components/ui/mds';
import { studioPeople } from '@/features/people/api/people';
import { AddPersonForm } from '@/features/people/components/AddPersonForm';
import { PeopleTable } from '@/features/people/components/PeopleTable';
import { currentViewer } from '@/lib/auth/currentViewer';
import { getRepo } from '@/lib/data/getRepo';
import { SectionHead } from '../SectionHead';

export const metadata: Metadata = { title: 'People' };

export default async function StudioPeoplePage({ params }: PageProps<'/[space]/studio/people'>) {
  const viewer = await currentViewer((await params).space);
  const view = viewer ? await studioPeople(getRepo(), viewer) : null;
  if (!viewer || !view) notFound();
  return (
    <Stack gap="loose">
      <SectionHead
        section="People"
        viewer={viewer}
        action={
          <DialogButton label="Add person">
            <AddPersonForm offers={view.offers} />
          </DialogButton>
        }
      />
      <PeopleTable rows={view.people} locale={viewer.space.locale} />
    </Stack>
  );
}
