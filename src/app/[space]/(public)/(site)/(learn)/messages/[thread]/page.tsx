// One direct message thread of the viewer, from any site (G30 global inbox). Opening it marks it read.
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { facePhotos } from '@/app/[space]/facePhotos';
import { Faces } from '@/components/Face/Face';
import { LiveRefresh } from '@/components/LiveRefresh/LiveRefresh';
import { typingConfig } from '@/components/Typing/typingConfig';
import { dmThreadPage } from '@/features/community/api/dms';
import { chatAction } from '@/features/community/chatActions';
import { DmThread } from '@/features/community/components/DmThread';
import { currentViewer } from '@/lib/auth/currentViewer';
import { getRepo } from '@/lib/data/getRepo';
import { liveTopic, typingTopic } from '@/lib/realtime/topics';

export const metadata: Metadata = { title: 'Messages' };

export default async function DmThreadRoute({ params }: PageProps<'/[space]/messages/[thread]'>) {
  const { space, thread } = await params;
  const viewer = await currentViewer(space);
  const page = viewer && (await dmThreadPage(getRepo(), viewer, thread, new Date()));
  if (!viewer || !page) notFound();
  return (
    <>
      <LiveRefresh topics={[liveTopic.dm(page.threadId)]} />
      <Faces photos={await facePhotos(viewer, page.spaceId)}>
        <DmThread
          page={page}
          action={chatAction}
          typing={typingConfig(typingTopic.dm(page.threadId), viewer.profile?.id ?? null, [page.other])}
        />
      </Faces>
    </>
  );
}
