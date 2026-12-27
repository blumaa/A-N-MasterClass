// Space addresses for platform pages (G17): main host, else <slug>.<platform host>, else none yet.
import type { Repo } from '@/lib/data/repo';
import type { Space } from '@/lib/data/types';
import { mainHost } from '@/lib/tenancy/hostSpace';
import { spaceAddress } from '@/lib/tenancy/origin';

/** address null: the space cannot be reached yet (attach a domain). */
export type SpaceLink = { space: Space; address: string | null };

export async function spaceLinks(repo: Repo, platformOrigin: string, spaces: Space[]): Promise<SpaceLink[]> {
  const domains = await repo.primaryDomains();
  return spaces.map((space) => ({ space, address: spaceAddress(platformOrigin, space.slug, mainHost(space, domains)) }));
}

export async function spaceLinkBySlug(repo: Repo, platformOrigin: string, slug: string): Promise<SpaceLink | null> {
  const space = await repo.spaceBySlug(slug);
  return space ? ((await spaceLinks(repo, platformOrigin, [space]))[0] ?? null) : null;
}
