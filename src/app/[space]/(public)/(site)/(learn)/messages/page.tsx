// The viewer's direct messages (G12; top bar envelope, G30). Exists while the community has DMs on.
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { LiveRefresh } from '@/components/LiveRefresh/LiveRefresh';
import { Heading, Stack } from '@/components/ui/mds';
import { sectionShell } from '@/app/[space]/sectionShell';
import { dmInbox } from '@/features/community/api/dms';
import { DmInbox } from '@/features/community/components/DmInbox';
import { getRepo } from '@/lib/data/getRepo';
import { liveTopic } from '@/lib/realtime/topics';

export const metadata: Metadata = { title: 'Messages' };

export default async function MessagesRoute({ params }: PageProps<'/[space]/messages'>) {
  const data = await sectionShell((await params).space);
  const items = data?.shell.nav.dms ? await dmInbox(getRepo(), data.viewer, data.shell.community, new Date()) : null;
  if (!data?.viewer.profile || !items) notFound();
  return (
    <Stack gap="loose">
      <LiveRefresh topics={[liveTopic.inbox(data.viewer.profile.id)]} />
      <Heading level={1} variant="title">
        Messages
      </Heading>
      <DmInbox items={items} />
    </Stack>
  );
}
