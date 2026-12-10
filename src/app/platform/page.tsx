// Platform home (G1). Super admin: every space, create a space with its owner, platform people.
// Creator: own spaces, a new own space.
import { headers } from 'next/headers';
import { Heading, Stack } from '@/components/ui/mds';
import { spaceLinks } from '@/features/platform/api/addresses';
import { ownedSpaces } from '@/features/platform/api/creator';
import { platformPeople } from '@/features/platform/api/people';
import { platformSpaces } from '@/features/platform/api/spaces';
import { NewSpaceForm } from '@/features/platform/components/ClaimForms';
import { CreatorSpaces, NewOwnSpaceForm } from '@/features/platform/components/CreatorSpaces';
import { PlatformPeople } from '@/features/platform/components/PlatformPeople';
import { SpacesTable } from '@/features/platform/components/SpacesTable';
import type { PlatformUser } from '@/lib/auth/platformUser';
import { getRepo } from '@/lib/data/getRepo';
import { headersOrigin } from '@/lib/tenancy/origin';
import { requirePlatformUser } from './guard';

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Stack as="section" gap="base" aria-label={title}>
      <Heading level={2} variant="subtitle">
        {title}
      </Heading>
      {children}
    </Stack>
  );
}

async function AdminHome({ user }: { user: PlatformUser }) {
  const repo = getRepo();
  const [spaces, people, h] = await Promise.all([platformSpaces(repo), platformPeople(repo), headers()]);
  const links = await spaceLinks(repo, headersOrigin(h), spaces);
  return (
    <Stack gap="loose">
      <Heading level={1} variant="title">
        Spaces
      </Heading>
      <SpacesTable spaces={links} />
      <Section title="New space">
        <NewSpaceForm />
      </Section>
      <Section title="Platform people">
        <PlatformPeople people={people} viewerId={user.profile.id} />
      </Section>
    </Stack>
  );
}

async function CreatorHome({ user }: { user: PlatformUser }) {
  const repo = getRepo();
  const [spaces, h] = await Promise.all([ownedSpaces(repo, user.profile.id), headers()]);
  const owned = await spaceLinks(repo, headersOrigin(h), spaces);
  return (
    <Stack gap="loose">
      <Heading level={1} variant="title">
        Your spaces
      </Heading>
      <CreatorSpaces spaces={owned} />
      <Section title="New space">
        <NewOwnSpaceForm />
      </Section>
    </Stack>
  );
}

export default async function PlatformHome() {
  const user = await requirePlatformUser();
  return user.role === 'admin' ? <AdminHome user={user} /> : <CreatorHome user={user} />;
}
