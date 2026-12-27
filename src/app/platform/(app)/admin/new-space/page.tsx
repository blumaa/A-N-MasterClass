// Platform > New space (G1): the platform admin picks the organization and names the first admin.
import type { Metadata } from 'next';
import { PageHeader } from '@/components/PageHeader/PageHeader';
import { organizationOptions } from '@/features/platform/api/organizations';
import { NewSpaceForm } from '@/features/platform/components/NewSpaceForm';
import { getRepo } from '@/lib/data/getRepo';
import { platformSpacesHref } from '@/lib/platformPaths';
import { requirePlatformAdmin } from '../../guard';

export const metadata: Metadata = { title: 'New space' };

export default async function NewSpacePage() {
  await requirePlatformAdmin();
  return (
    <>
      <PageHeader title="New space" crumbs={[{ label: 'Spaces', href: platformSpacesHref }]} />
      <NewSpaceForm organizations={await organizationOptions(getRepo())} />
    </>
  );
}
