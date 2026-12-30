// Studio > Content library (G35): files, steps or lessons on the left, the open one on the right (G58).
import { notFound } from 'next/navigation';
import { ListArea } from '@/components/ListDetail/ListArea';
import { PageHeader } from '@/components/PageHeader/PageHeader';
import { contentLibrary } from '@/features/studio/api/library';
import { LibraryBrowser } from '@/features/studio/components/LibraryBrowser';
import { studioLibraryHref, studioLibraryItemsHref } from '@/features/studio/paths';
import { currentViewer } from '@/lib/auth/currentViewer';
import { getRepo } from '@/lib/data/getRepo';

export default async function StudioLibraryLayout({ params, children }: LayoutProps<'/[space]/studio/library'>) {
  const { space } = await params;
  const viewer = await currentViewer(space);
  const library = viewer && (await contentLibrary(getRepo(), viewer));
  if (!library) notFound();
  return (
    <ListArea
      head={<PageHeader title="Content library" description="Everything you make lives here. Use it in as many programs as you like." />}
      label="Open content"
      back={{ href: studioLibraryHref, name: 'Content library' }}
      itemsUnder={studioLibraryItemsHref}
      empty={library.items.length === 0}
      list={<LibraryBrowser library={library} />}
    >
      {children}
    </ListArea>
  );
}
