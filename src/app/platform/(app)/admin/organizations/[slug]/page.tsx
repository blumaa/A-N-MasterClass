// Platform > one organization (G45).
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { platformOrganization } from '@/features/platform/api/organizations';
import { OrganizationDetail } from '@/features/platform/components/OrganizationDetail';
import { getRepo, getServiceRepo } from '@/lib/data/getRepo';
import { headersOrigin } from '@/lib/tenancy/origin';
import { requirePlatformAdmin } from '../../../guard';
import { closingAction } from './closingActions';

/** Closing calls PayPal and sends email before it answers. */
export const maxDuration = 300;

export default async function PlatformOrganizationPage({ params }: PageProps<'/platform/admin/organizations/[slug]'>) {
  await requirePlatformAdmin();
  const detail = await platformOrganization(getRepo(), getServiceRepo(), headersOrigin(await headers()), (await params).slug, new Date());
  if (!detail) notFound();
  return <OrganizationDetail detail={detail} closingAction={closingAction} />;
}
