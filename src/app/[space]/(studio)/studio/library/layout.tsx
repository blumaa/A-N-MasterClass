// Studio > Content library (G35): every resource, step and lesson on the left, the open one on the right (G58).
import { notFound } from 'next/navigation';
import { BehindItem, ListDetail } from '@/components/ListDetail/ListDetail';
import { PageHeader } from '@/components/PageHeader/PageHeader';
import { Stack } from '@/components/ui/mds';
import { contentLibrary } from '@/features/studio/api/library';
import { LibraryBrowser } from '@/features/studio/components/LibraryBrowser';
import { NewContent } from '@/features/studio/components/NewContent';
import { studioLibraryHref, studioLibraryItemsHref } from '@/features/studio/paths';
import { currentViewer } from '@/lib/auth/currentViewer';
import { getRepo } from '@/lib/data/getRepo';

export default async function StudioLibraryLayout({ params, children }: LayoutProps<'/[space]/studio/library'>) {
  const { space } = await params;
  const viewer = await currentViewer(space);
  const library = viewer && (await contentLibrary(getRepo(), viewer));
  if (!library) notFound();
  return (
    <Stack gap="loose">
      <BehindItem itemsUnder={studioLibraryItemsHref}>
        <PageHeader title="Content library" description="Everything you make lives here. Use it in as many programs as you like." actions={<NewContent />} />
      </BehindItem>
      <ListDetail
        label="Open content"
        back={{ href: studioLibraryHref, name: 'Content library' }}
        itemsUnder={studioLibraryItemsHref}
        single={library.items.length === 0}
        list={<LibraryBrowser library={library} />}
      >
        {children}
      </ListDetail>
    </Stack>
  );
}
