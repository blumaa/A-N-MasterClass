// Studio > Content library > one resource.
import { cache } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PageHeader } from '@/components/PageHeader/PageHeader';
import { Badge, Stack } from '@/components/ui/mds';
import { libraryResource } from '@/features/studio/api/library';
import { ResourceEditor } from '@/features/studio/components/ResourceEditor';
import { RESOURCE_KIND_LABELS } from '@/features/studio/contentKinds';
import { studioLibraryHref } from '@/features/studio/paths';
import { currentViewer } from '@/lib/auth/currentViewer';
import { getRepo } from '@/lib/data/getRepo';

type Props = PageProps<'/[space]/studio/library/resources/[id]'>;

// cache: generateMetadata and the page both load it (one set of queries per request).
const loadBy = cache(async (space: string, id: string) => {
  const viewer = await currentViewer(space);
  return viewer && libraryResource(getRepo(), viewer, id);
});

async function load(params: Props['params']) {
  const { space, id } = await params;
  return loadBy(space, id);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const data = await load(params);
  return data ? { title: `Edit ${data.resource.title}` } : {};
}

export default async function StudioResourcePage({ params }: Props) {
  const data = await load(params);
  if (!data) notFound();
  return (
    <Stack gap="loose">
      <PageHeader
        title={data.resource.title}
        crumbs={[{ label: 'Content library', href: studioLibraryHref }]}
        badges={<Badge tone="neutral">{RESOURCE_KIND_LABELS[data.resource.kind]}</Badge>}
      />
      <ResourceEditor data={data} />
    </Stack>
  );
}
