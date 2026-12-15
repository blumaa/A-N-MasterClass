// The viewer's direct messages from every site (G12; global inbox + top bar envelope, G30).
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { LiveRefresh } from '@/components/LiveRefresh/LiveRefresh';
import { Heading, Stack } from '@/components/ui/mds';
import { dmInbox } from '@/features/community/api/dms';
import { DmInbox } from '@/features/community/components/DmInbox';
import { currentViewer } from '@/lib/auth/currentViewer';
import { getRepo } from '@/lib/data/getRepo';
import { liveTopic } from '@/lib/realtime/topics';

export const metadata: Metadata = { title: 'Messages' };

export default async function MessagesRoute({ params }: PageProps<'/[space]/messages'>) {
  const viewer = await currentViewer((await params).space);
  if (!viewer?.profile) notFound();
  const items = await dmInbox(getRepo(), viewer, new Date());
  return (
    <Stack gap="loose">
      <LiveRefresh topics={[liveTopic.inbox(viewer.profile.id)]} />
      <Heading level={1} variant="title">
        Messages
      </Heading>
      <DmInbox items={items} />
    </Stack>
  );
}
