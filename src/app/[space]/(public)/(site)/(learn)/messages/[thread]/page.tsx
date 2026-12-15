// One direct message thread of the viewer. Opening it marks it read.
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { LiveRefresh } from '@/components/LiveRefresh/LiveRefresh';
import { typingConfig } from '@/components/Typing/typingConfig';
import { sectionShell } from '@/app/[space]/sectionShell';
import { dmThreadPage } from '@/features/community/api/dms';
import { chatAction } from '@/features/community/chatActions';
import { DmThread } from '@/features/community/components/DmThread';
import { getRepo } from '@/lib/data/getRepo';
import { liveTopic, typingTopic } from '@/lib/realtime/topics';

export const metadata: Metadata = { title: 'Messages' };

export default async function DmThreadRoute({ params }: PageProps<'/[space]/messages/[thread]'>) {
  const { space, thread } = await params;
  const data = await sectionShell(space);
  const page = data && (await dmThreadPage(getRepo(), data.viewer, data.shell.community, thread, new Date()));
  if (!data || !page) notFound();
  return (
    <>
      <LiveRefresh topics={[liveTopic.dm(page.threadId)]} />
      <DmThread
        communityId={data.shell.community.id}
        page={page}
        action={chatAction}
        typing={typingConfig(typingTopic.dm(page.threadId), data.viewer.profile?.id ?? null, [page.other])}
      />
    </>
  );
}
