// Studio > History (G47).
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Heading, Stack, Text } from '@/components/ui/mds';
import { isHubSpace } from '@/config/platform';
import { history } from '@/features/platform/api/history';
import { HistoryList } from '@/features/platform/components/HistoryList';
import { currentViewer } from '@/lib/auth/currentViewer';
import { getRepo } from '@/lib/data/getRepo';

export const metadata: Metadata = { title: 'History' };

export default async function StudioHistoryPage({ params }: PageProps<'/[space]/studio/history'>) {
  const viewer = await currentViewer((await params).space);
  const entries = await history(getRepo(), viewer);
  if (!viewer || !entries) notFound();
  return (
    <Stack gap="loose">
      <Heading level={1} variant="title">
        History
      </Heading>
      <Text tone="secondary">
        {isHubSpace(viewer.space)
          ? 'Who changed the shared parts: front page, look, community. Every admin sees this list.'
          : 'What the platform owner changed in your space. Your own changes are not listed.'}
      </Text>
      <HistoryList entries={entries} />
    </Stack>
  );
}
