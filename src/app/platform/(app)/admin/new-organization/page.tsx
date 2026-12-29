// Platform > New organization (G45).
import type { Metadata } from 'next';
import { PageHeader } from '@/components/PageHeader/PageHeader';
import { NewOrganizationForm } from '@/features/platform/components/NewOrganizationForm';
import { platformOrganizationsHref } from '@/lib/platformPaths';
import { requirePlatformAdmin } from '../../guard';

export const metadata: Metadata = { title: 'New organization' };

export default async function NewOrganizationPage() {
  await requirePlatformAdmin();
  return (
    <>
      <PageHeader title="New organization" crumbs={[{ label: 'Organizations', href: platformOrganizationsHref }]} />
      <NewOrganizationForm />
    </>
  );
}
