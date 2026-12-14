// Platform > one space: owners and their sign-in links, status, web address (G1).
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { platformSpace } from '@/features/platform/api/spaces';
import { SpaceDetail } from '@/features/platform/components/SpaceDetail';
import { getRepo } from '@/lib/data/getRepo';
import { headersOrigin } from '@/lib/tenancy/origin';
import { requirePlatformAdmin } from '../../../guard';

export default async function PlatformSpacePage({ params }: PageProps<'/platform/admin/spaces/[slug]'>) {
  await requirePlatformAdmin();
  const detail = await platformSpace(getRepo(), headersOrigin(await headers()), (await params).slug, new Date());
  if (!detail) notFound();
  return <SpaceDetail detail={detail} />;
}
