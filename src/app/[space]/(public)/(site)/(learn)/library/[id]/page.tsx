// One piece of content in the member library (G39).
import { cache } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PageHeader } from '@/components/PageHeader/PageHeader';
import { ResourceBlock } from '@/components/ResourceBlock/ResourceBlock';
import { Stack } from '@/components/ui/mds';
import { memberResource } from '@/features/library/api/memberLibrary';
import { libraryFileHref, libraryHref } from '@/features/library/paths';
import { currentViewer } from '@/lib/auth/currentViewer';
import { getRepo } from '@/lib/data/getRepo';

type Props = PageProps<'/[space]/library/[id]'>;

// cache: generateMetadata and the page both load it (one set of queries per request).
const loadBy = cache(async (space: string, id: string) => {
  const viewer = await currentViewer(space);
  return viewer && memberResource(getRepo(), viewer, id, new Date());
});

async function load(params: Props['params']) {
  const { space, id } = await params;
  return loadBy(space, id);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const resource = await load(params);
  return resource ? { title: resource.title } : {};
}

export default async function LibraryItemPage({ params }: Props) {
  const resource = await load(params);
  if (!resource) notFound();
  return (
    <Stack gap="loose">
      <PageHeader title={resource.title} crumbs={[{ label: 'Library', href: libraryHref }]} />
      <ResourceBlock resource={resource} title={null} href={libraryFileHref(resource.id)} />
    </Stack>
  );
}
