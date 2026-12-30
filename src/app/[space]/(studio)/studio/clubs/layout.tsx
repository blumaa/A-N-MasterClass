// Studio > Clubs: list on the left, the open club with its tabs on the right (G61).
import { notFound } from 'next/navigation';
import { ListArea } from '@/components/ListDetail/ListArea';
import { PageHeader } from '@/components/PageHeader/PageHeader';
import { studioClubs } from '@/features/clubs/api/studio';
import { ClubList } from '@/features/clubs/components/StudioClubs';
import { studioClubsHref } from '@/features/clubs/paths';
import { currentViewer } from '@/lib/auth/currentViewer';
import { getRepo } from '@/lib/data/getRepo';

export default async function StudioClubsLayout({ params, children }: LayoutProps<'/[space]/studio/clubs'>) {
  const viewer = await currentViewer((await params).space);
  const clubs = viewer ? await studioClubs(getRepo(), viewer) : null;
  if (!clubs) notFound();
  return (
    <ListArea
      head={<PageHeader title="Clubs" />}
      label="Open club"
      back={{ href: studioClubsHref, name: 'Clubs' }}
      empty={clubs.length === 0}
      list={<ClubList clubs={clubs} />}
    >
      {children}
    </ListArea>
  );
}
