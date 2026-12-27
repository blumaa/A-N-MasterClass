// Platform > one organization (G45).
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { platformOrganization } from '@/features/platform/api/organizations';
import { OrganizationDetail } from '@/features/platform/components/OrganizationDetail';
import { getRepo } from '@/lib/data/getRepo';
import { headersOrigin } from '@/lib/tenancy/origin';
import { requirePlatformAdmin } from '../../../guard';

export default async function PlatformOrganizationPage({ params }: PageProps<'/platform/admin/organizations/[slug]'>) {
  await requirePlatformAdmin();
  const detail = await platformOrganization(getRepo(), headersOrigin(await headers()), (await params).slug);
  if (!detail) notFound();
  return <OrganizationDetail detail={detail} />;
}
