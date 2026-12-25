// Studio > People > Team: staff (admin, assistant, support) — G15, staff.manage.
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Heading, Stack } from '@/components/ui/mds';
import { studioTeam } from '@/features/team/api/team';
import { InviteStaffForm } from '@/features/team/components/InviteStaffForm';
import { TeamTable } from '@/features/team/components/TeamTable';
import { currentViewer } from '@/lib/auth/currentViewer';
import { getRepo } from '@/lib/data/getRepo';
import { SectionHead } from '../SectionHead';

export const metadata: Metadata = { title: 'Team' };

export default async function StudioTeamPage({ params }: PageProps<'/[space]/studio/team'>) {
  const viewer = await currentViewer((await params).space);
  const rows = viewer ? await studioTeam(getRepo(), viewer) : null;
  if (!viewer || !rows) notFound();
  return (
    <Stack gap="loose">
      <SectionHead section="People" role={viewer.role} />
      <TeamTable rows={rows} />
      <Stack gap="base">
        <Heading level={2} variant="subtitle">
          Add someone
        </Heading>
        <InviteStaffForm />
      </Stack>
    </Stack>
  );
}
