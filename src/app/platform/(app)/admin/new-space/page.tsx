// Platform > New space (G1). Super admin names the owner; a creator owns it.
import type { Metadata } from 'next';
import { PageHeader } from '@/components/PageHeader/PageHeader';
import { organizationOptions } from '@/features/platform/api/organizations';
import { NewOwnSpaceForm } from '@/features/platform/components/CreatorSpaces';
import { NewSpaceForm } from '@/features/platform/components/NewSpaceForm';
import { getRepo } from '@/lib/data/getRepo';
import { platformSpacesHref } from '@/lib/platformPaths';
import { requirePlatformUser } from '../../guard';

export const metadata: Metadata = { title: 'New space' };

export default async function NewSpacePage() {
  const { role } = await requirePlatformUser();
  const organizations = await organizationOptions(getRepo());
  return (
    <>
      <PageHeader title="New space" crumbs={[{ label: role === 'admin' ? 'Spaces' : 'Your spaces', href: platformSpacesHref }]} />
      {role === 'admin' ? <NewSpaceForm organizations={organizations} /> : <NewOwnSpaceForm organizations={organizations} />}
    </>
  );
}
