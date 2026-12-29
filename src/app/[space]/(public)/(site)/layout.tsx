// Gate for the site of a space: who gets into a draft, hidden or closed one (canSeeSpace). Chrome lives in the parent [space] layout.
import { notFound } from 'next/navigation';
import { canSeeSpace, shutOut } from '@/lib/auth/belongs';
import { currentViewer } from '@/lib/auth/currentViewer';
import { getRepo } from '@/lib/data/getRepo';
import { ClosedSite } from '../../ClosedSite';

export default async function SiteLayout({ children, params }: LayoutProps<'/[space]'>) {
  const viewer = await currentViewer((await params).space);
  if (!viewer) notFound();
  const now = new Date();
  if (viewer.closing && shutOut(viewer, now)) {
    return <ClosedSite name={viewer.space.name} now={now} email={viewer.profile?.email ?? null} {...viewer.closing} />;
  }
  if (!(await canSeeSpace(getRepo(), viewer, now))) notFound();
  return children;
}
