// Review feed for channel moderators (and staff), out of the forum (G30, account menu > Moderation):
// reports, pending, rejected, hidden and locked posts, and the moderation log (?tab=, log filters
// ?action=&from=&to=). Only the channels they moderate; never who reported unless they are staff.
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { communityAction } from '@/app/[space]/communityActions';
import { reportAction } from '@/app/[space]/reportActions';
import { sectionShell } from '@/app/[space]/sectionShell';
import { Heading, Stack } from '@/components/ui/mds';
import { logFilterOf, review, reviewTabOf } from '@/features/community/api/review';
import { ReviewFeed } from '@/features/community/components/ReviewFeed';
import { moderationHref } from '@/features/community/paths';
import { getRepo } from '@/lib/data/getRepo';

export const metadata: Metadata = { title: 'Moderation' };

export default async function ModerationRoute({ params, searchParams }: PageProps<'/[space]/moderation'>) {
  const [{ space }, query] = await Promise.all([params, searchParams]);
  const data = await sectionShell(space);
  const feed = data && (await review(getRepo(), data.viewer, data.shell.community, reviewTabOf(query.tab), logFilterOf(query), new Date()));
  if (!feed) notFound();
  return (
    <Stack gap="loose">
      <Heading level={1} variant="title">
        Moderation
      </Heading>
      <ReviewFeed review={feed} page={moderationHref} action={communityAction} report={reportAction} />
    </Stack>
  );
}
