// Platform > one space: admins and their sign-in links, status, web address (G1), organization (G45).
// An organization's short name leads to its own page.
import { headers } from 'next/headers';
import { notFound, redirect } from 'next/navigation';
import { isHubSpace } from '@/config/platform';
import { organizationOptions } from '@/features/platform/api/organizations';
import { platformSpace } from '@/features/platform/api/spaces';
import { SpaceDetail } from '@/features/platform/components/SpaceDetail';
import { getRepo } from '@/lib/data/getRepo';
import { platformOrganizationHref } from '@/lib/platformPaths';
import { headersOrigin } from '@/lib/tenancy/origin';
import { requirePlatformAdmin } from '../../../guard';

export default async function PlatformSpacePage({ params }: PageProps<'/platform/admin/spaces/[slug]'>) {
  await requirePlatformAdmin();
  const repo = getRepo();
  const [detail, organizations] = await Promise.all([
    platformSpace(repo, headersOrigin(await headers()), (await params).slug, new Date()),
    organizationOptions(repo),
  ]);
  if (!detail) notFound();
  if (isHubSpace(detail.space)) redirect(platformOrganizationHref(detail.space.slug));
  return <SpaceDetail detail={detail} organizations={organizations} />;
}
