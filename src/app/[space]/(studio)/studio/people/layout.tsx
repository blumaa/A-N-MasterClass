// Studio > People (customers.manage): list on the left, one person's access on the right (G61).
import { notFound } from 'next/navigation';
import { ListArea } from '@/components/ListDetail/ListArea';
import { studioPeople } from '@/features/people/api/people';
import { PeopleList } from '@/features/people/components/PeopleList';
import { studioPeopleHref } from '@/features/people/paths';
import { currentViewer } from '@/lib/auth/currentViewer';
import { getRepo } from '@/lib/data/getRepo';
import { SectionHead } from '../SectionHead';

export default async function StudioPeopleLayout({ params, children }: LayoutProps<'/[space]/studio/people'>) {
  const viewer = await currentViewer((await params).space);
  const view = viewer ? await studioPeople(getRepo(), viewer) : null;
  if (!viewer || !view) notFound();
  return (
    <ListArea
      head={<SectionHead section="People" viewer={viewer} />}
      label="Open person"
      back={{ href: studioPeopleHref, name: 'People' }}
      empty={view.people.length === 0}
      list={<PeopleList view={view} locale={viewer.space.locale} />}
    >
      {children}
    </ListArea>
  );
}
