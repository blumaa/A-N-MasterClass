// Platform home: every space, create a space with its owner, platform admins (G1).
import { Heading, Stack } from '@/components/ui/mds';
import { platformAdmins } from '@/features/platform/api/admins';
import { platformSpaces } from '@/features/platform/api/spaces';
import { NewSpaceForm } from '@/features/platform/components/ClaimForms';
import { PlatformAdmins } from '@/features/platform/components/PlatformAdmins';
import { SpacesTable } from '@/features/platform/components/SpacesTable';
import { getRepo } from '@/lib/data/getRepo';
import { requirePlatformAdmin } from './guard';

export default async function PlatformHome() {
  const viewer = await requirePlatformAdmin();
  const repo = getRepo();
  const [spaces, admins] = await Promise.all([platformSpaces(repo), platformAdmins(repo)]);
  return (
    <Stack gap="loose">
      <Heading level={1} variant="title">
        Spaces
      </Heading>
      <SpacesTable spaces={spaces} />
      <Stack as="section" gap="base" aria-label="New space">
        <Heading level={2} variant="subtitle">
          New space
        </Heading>
        <NewSpaceForm />
      </Stack>
      <Stack as="section" gap="base" aria-label="Platform admins">
        <Heading level={2} variant="subtitle">
          Platform admins
        </Heading>
        <PlatformAdmins admins={admins} viewerId={viewer.id} />
      </Stack>
    </Stack>
  );
}
