// Studio > Content library > one lesson.
import { cache } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Stack } from '@/components/ui/mds';
import { libraryLesson } from '@/features/studio/api/library';
import { ItemHead } from '@/features/studio/components/ItemHead';
import { LessonEditor } from '@/features/studio/components/LessonEditor';
import { studioLibraryHref } from '@/features/studio/paths';
import { currentViewer } from '@/lib/auth/currentViewer';
import { getRepo } from '@/lib/data/getRepo';

type Props = PageProps<'/[space]/studio/library/lessons/[id]'>;

// cache: generateMetadata and the page both load it (one set of queries per request).
const loadBy = cache(async (space: string, id: string) => {
  const viewer = await currentViewer(space);
  return viewer && libraryLesson(getRepo(), viewer, id);
});

async function load(params: Props['params']) {
  const { space, id } = await params;
  return loadBy(space, id);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const data = await load(params);
  return data ? { title: `Edit ${data.lesson.title}` } : {};
}

export default async function StudioLibraryLessonPage({ params }: Props) {
  const data = await load(params);
  if (!data) notFound();
  return (
    <Stack gap="loose">
      <ItemHead type="lessons" item={data.lesson} crumbs={[{ label: 'Content library', href: studioLibraryHref }]} />
      <LessonEditor data={data} />
    </Stack>
  );
}
