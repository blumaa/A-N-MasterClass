// Gate for the site of a space: who gets into a draft or hidden one (canSeeSpace). Chrome lives in the parent [space] layout.
import { notFound } from 'next/navigation';
import { canSeeSpace } from '@/lib/auth/belongs';
import { currentViewer } from '@/lib/auth/currentViewer';
import { getRepo } from '@/lib/data/getRepo';

export default async function SiteLayout({ children, params }: LayoutProps<'/[space]'>) {
  const viewer = await currentViewer((await params).space);
  if (!viewer || !(await canSeeSpace(getRepo(), viewer, new Date()))) notFound();
  return children;
}
