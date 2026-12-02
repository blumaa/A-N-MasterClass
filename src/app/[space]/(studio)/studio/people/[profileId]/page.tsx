// Studio > People > one person: their access, revoke, grant an offer (customers.manage).
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { BackLink } from '@/components/ui/links';
import { Heading, Stack, Text } from '@/components/ui/mds';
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
      <BackLink href={studioPeopleHref}>People</BackLink>
      <Stack gap="tight">
        <Heading level={1} variant="title">
          {person.displayName ?? person.email}
        </Heading>
        <Text tone="secondary">{person.email}</Text>
      </Stack>
      <PersonAccess person={person} locale={viewer.space.locale} />
    </Stack>
  );
}
