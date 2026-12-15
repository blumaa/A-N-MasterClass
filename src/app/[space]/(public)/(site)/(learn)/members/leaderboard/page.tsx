// Members > Leaderboard (G30): ?period=week|month (default all time).
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Stack } from '@/components/ui/mds';
import { sectionShell } from '@/app/[space]/sectionShell';
import { LEADERBOARD_PERIODS, leaderboard, type LeaderboardPeriod } from '@/features/community/api/points';
import { LeaderboardTable } from '@/features/community/components/Leaderboard';
import { SectionHead } from '@/features/community/components/SectionHead';
import { leaderboardHref } from '@/features/community/paths';
import { memberTabs } from '@/features/community/sections';
import { getRepo } from '@/lib/data/getRepo';

export const metadata: Metadata = { title: 'Leaderboard' };

const periodOf = (raw: string | string[] | undefined): LeaderboardPeriod => LEADERBOARD_PERIODS.find((p) => p === raw) ?? 'all';

export default async function LeaderboardRoute({ params, searchParams }: PageProps<'/[space]/members/leaderboard'>) {
  const [{ space }, query] = await Promise.all([params, searchParams]);
  const data = await sectionShell(space);
  const board = data && (await leaderboard(getRepo(), data.viewer, data.shell.community, data.shell.access, periodOf(query.period), new Date()));
  if (!data || !board) notFound();
  return (
    <Stack gap="loose">
      <SectionHead title="Members" tabs={memberTabs(data.shell.nav)} current={leaderboardHref()} />
      <LeaderboardTable board={board} />
    </Stack>
  );
}
