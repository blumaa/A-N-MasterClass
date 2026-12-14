// `/community`: one community per space (G29), so this opens it. Platform host: the hub community.
import { notFound, redirect } from 'next/navigation';
import { spaceCommunitySlug } from '@/features/community/api/feed';
import { communityHref } from '@/features/community/paths';
import { currentViewer } from '@/lib/auth/currentViewer';
import { getRepo } from '@/lib/data/getRepo';

export default async function CommunityIndexPage({ params }: PageProps<'/[space]/community'>) {
  const viewer = await currentViewer((await params).space);
  if (!viewer) notFound();
  const slug = await spaceCommunitySlug(getRepo(), viewer, new Date());
  if (!slug) notFound();
  redirect(communityHref(slug));
}
