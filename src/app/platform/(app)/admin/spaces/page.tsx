// Platform home (G1): every space.
import { headers } from 'next/headers';
import { PageHeader } from '@/components/PageHeader/PageHeader';
import { ButtonLink } from '@/components/ui/links';
import { platformSpaces } from '@/features/platform/api/spaces';
import { SpacesTable } from '@/features/platform/components/SpacesTable';
import { getRepo } from '@/lib/data/getRepo';
import { platformNewSpaceHref } from '@/lib/platformPaths';
import { headersOrigin } from '@/lib/tenancy/origin';
import { requirePlatformAdmin } from '../../guard';

export default async function PlatformSpacesPage() {
  await requirePlatformAdmin();
  const spaces = await platformSpaces(getRepo(), headersOrigin(await headers()));
  return (
    <>
      <PageHeader
        title="Spaces"
        description="Every space on the platform. Open one to manage its owner, status and web address."
        actions={<ButtonLink href={platformNewSpaceHref}>New space</ButtonLink>}
      />
      <SpacesTable spaces={spaces} />
    </>
  );
}
