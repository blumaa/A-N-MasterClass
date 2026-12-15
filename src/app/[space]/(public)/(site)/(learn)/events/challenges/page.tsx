// Events > Challenges (Kajabi gamification, G30), while the viewer's access group has them on.
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Stack } from '@/components/ui/mds';
import { challengeList } from '@/features/community/api/challenges';
import { ChallengeList } from '@/features/community/components/Challenges';
import { SectionHead } from '@/features/community/components/SectionHead';
import { challengesHref } from '@/features/community/paths';
import { eventTabs } from '@/features/community/sections';
import { getRepo } from '@/lib/data/getRepo';
import { sectionShell } from '@/app/[space]/sectionShell';

export const metadata: Metadata = { title: 'Challenges' };

export default async function ChallengesRoute({ params }: PageProps<'/[space]/events/challenges'>) {
  const data = await sectionShell((await params).space);
  const challenges = data && (await challengeList(getRepo(), data.viewer, data.shell.community, data.shell.access, new Date()));
  if (!data || !challenges) notFound();
  return (
    <Stack gap="loose">
      <SectionHead title="Events" tabs={eventTabs(data.shell.nav)} current={challengesHref} />
      <ChallengeList challenges={challenges} />
    </Stack>
  );
}
