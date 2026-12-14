// Platform home (G1). Super admin: every space. Creator: own spaces. Both: a New space button.
import { headers } from 'next/headers';
import { PageHeader } from '@/components/PageHeader/PageHeader';
import { ButtonLink } from '@/components/ui/links';
import { EmptyState } from '@/components/ui/mds';
import { spaceLinks } from '@/features/platform/api/addresses';
import { ownedSpaces } from '@/features/platform/api/creator';
import { platformSpaces } from '@/features/platform/api/spaces';
import { CreatorSpaces } from '@/features/platform/components/CreatorSpaces';
import { SpacesTable } from '@/features/platform/components/SpacesTable';
import type { PlatformUser } from '@/lib/auth/platformUser';
import { getRepo } from '@/lib/data/getRepo';
import { platformNewSpaceHref } from '@/lib/platformPaths';
import { headersOrigin } from '@/lib/tenancy/origin';
import { requirePlatformUser } from '../../guard';

const newSpace = <ButtonLink href={platformNewSpaceHref}>New space</ButtonLink>;

async function AdminSpaces() {
  const spaces = await platformSpaces(getRepo(), headersOrigin(await headers()));
  return (
    <>
      <PageHeader title="Spaces" description="Every space on the platform. Open one to manage its owner, status and web address." actions={newSpace} />
      <SpacesTable spaces={spaces} />
    </>
  );
}

async function CreatorHome({ user }: { user: PlatformUser }) {
  const repo = getRepo();
  const [spaces, h] = await Promise.all([ownedSpaces(repo, user.profile.id), headers()]);
  const owned = await spaceLinks(repo, headersOrigin(h), spaces);
  return (
    <>
      <PageHeader title="Your spaces" actions={owned.length > 0 ? newSpace : undefined} />
      {owned.length === 0 ? (
        <EmptyState title="No spaces yet" description="Create your first space. You can build it in private and open it when ready." action={newSpace} />
      ) : (
        <CreatorSpaces spaces={owned} />
      )}
    </>
  );
}

export default async function PlatformSpacesPage() {
  const user = await requirePlatformUser();
  return user.role === 'admin' ? <AdminSpaces /> : <CreatorHome user={user} />;
}
