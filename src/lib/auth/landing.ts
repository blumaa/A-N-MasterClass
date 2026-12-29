// Where a person who just signed in lands. On an organization's own site everyone has a name first
// (G46): having that profile is what makes them a member. Spaces ask nothing.
import { isHubSpace } from '@/config/platform';
import type { Repo } from '@/lib/data/repo';
import type { Space } from '@/lib/data/types';
import { welcomeFor } from '@/lib/organizationPaths';
import { asPlatformAdmin } from './platformUser';

export async function landing(repo: Repo, space: Space, profileId: string, next: string): Promise<string> {
  if (!isHubSpace(space)) return next;
  const [person, admin] = await Promise.all([repo.personProfile(space.id, profileId), asPlatformAdmin(repo, profileId)]);
  return person || admin ? next : welcomeFor(next);
}
