// Members > Directory (G2: names from space profiles, G30). Shown while one of the viewer's access
// groups has the directory on (or the viewer is staff); Message buttons for DM targets.
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Stack } from '@/components/ui/mds';
import { sectionShell } from '@/app/[space]/sectionShell';
import { dmTargets } from '@/features/community/api/dms';
import { directory } from '@/features/community/api/feed';
import { chatAction } from '@/features/community/chatActions';
import { MemberList } from '@/features/community/components/MemberList';
import { SectionHead } from '@/features/community/components/SectionHead';
import { membersHref } from '@/features/community/paths';
import { memberTabs } from '@/features/community/sections';
import { getRepo } from '@/lib/data/getRepo';

export const metadata: Metadata = { title: 'Members' };

export default async function MembersRoute({ params }: PageProps<'/[space]/members'>) {
  const data = await sectionShell((await params).space);
  if (!data?.shell.access.directory) notFound();
  const { viewer, shell } = data;
  const repo = getRepo();
  const [members, targets] = await Promise.all([directory(repo, shell.community), dmTargets(repo, viewer, shell.community, new Date())]);
  return (
    <Stack gap="loose">
      <SectionHead title="Members" tabs={memberTabs(shell.nav)} current={membersHref} />
      <MemberList members={members} dm={{ communityId: shell.community.id, targets: [...targets], action: chatAction }} />
    </Stack>
  );
}
