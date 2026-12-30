// Studio > People > one person: their access, revoke, grant an offer (customers.manage).
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PageHeader } from '@/components/PageHeader/PageHeader';
import { Stack } from '@/components/ui/mds';
import { studioPerson } from '@/features/people/api/people';
import { PersonAccess } from '@/features/people/components/PersonAccess';
import { studioPeopleHref } from '@/features/people/paths';
import { currentViewer } from '@/lib/auth/currentViewer';
import { getRepo } from '@/lib/data/getRepo';

export const metadata: Metadata = { title: 'Person' };

export default async function StudioPersonPage({ params }: PageProps<'/[space]/studio/people/[profileId]'>) {
  const { space, profileId } = await params;
  const viewer = await currentViewer(space);
  const person = viewer ? await studioPerson(getRepo(), viewer, profileId, new Date()) : null;
  if (!viewer || !person) notFound();
  return (
    <Stack gap="loose">
      <PageHeader
        title={person.displayName ?? person.email}
        crumbs={[{ label: 'People', href: studioPeopleHref }]}
        description={person.displayName ? person.email : undefined}
      />
      <PersonAccess person={person} locale={viewer.space.locale} />
    </Stack>
  );
}
