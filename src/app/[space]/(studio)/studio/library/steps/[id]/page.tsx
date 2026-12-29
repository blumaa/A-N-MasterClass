// Studio > Content library > one step.
import { cache } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PageHeader } from '@/components/PageHeader/PageHeader';
import { Stack } from '@/components/ui/mds';
import { libraryStep } from '@/features/studio/api/library';
import { StepEditor } from '@/features/studio/components/StepEditor';
import { studioLibraryHref } from '@/features/studio/paths';
import { currentViewer } from '@/lib/auth/currentViewer';
import { getRepo } from '@/lib/data/getRepo';

type Props = PageProps<'/[space]/studio/library/steps/[id]'>;

// cache: generateMetadata and the page both load it (one set of queries per request).
const loadBy = cache(async (space: string, id: string) => {
  const viewer = await currentViewer(space);
  return viewer && libraryStep(getRepo(), viewer, id);
});

async function load(params: Props['params']) {
  const { space, id } = await params;
  return loadBy(space, id);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const data = await load(params);
  return data ? { title: `Edit ${data.step.title}` } : {};
}

export default async function StudioLibraryStepPage({ params }: Props) {
  const data = await load(params);
  if (!data) notFound();
  return (
    <Stack gap="loose">
      <PageHeader
        title={data.step.title}
        crumbs={[{ label: 'Content library', href: studioLibraryHref }]}
        description="Step"
      />
      <StepEditor data={data} />
    </Stack>
  );
}
