// Platform home (G45): every organization.
import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { PageHeader } from '@/components/PageHeader/PageHeader';
import { ButtonLink } from '@/components/ui/links';
import { platformOrganizations } from '@/features/platform/api/organizations';
import { OrganizationsTable } from '@/features/platform/components/OrganizationsTable';
import { getRepo } from '@/lib/data/getRepo';
import { platformNewOrganizationHref } from '@/lib/platformPaths';
import { headersOrigin } from '@/lib/tenancy/origin';
import { requirePlatformAdmin } from '../../guard';

export const metadata: Metadata = { title: 'Organizations' };

export default async function PlatformOrganizationsPage() {
  await requirePlatformAdmin();
  const organizations = await platformOrganizations(getRepo(), headersOrigin(await headers()));
  return (
    <>
      <PageHeader
        title="Organizations"
        description="Each has its own front page, community and members. Nobody sees one from another."
        actions={<ButtonLink href={platformNewOrganizationHref}>New organization</ButtonLink>}
      />
      <OrganizationsTable organizations={organizations} />
    </>
  );
}
