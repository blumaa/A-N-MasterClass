// Space addresses for platform pages (G17): primary domain, else <slug>.<platform host>, else none yet.
import type { Repo } from '@/lib/data/repo';
import type { Space } from '@/lib/data/types';
import { spaceAddress } from '@/lib/tenancy/origin';

/** address null: the space cannot be reached yet (attach a domain). */
export type SpaceLink = { space: Space; address: string | null };

export async function spaceLinks(repo: Repo, platformOrigin: string, spaces: Space[]): Promise<SpaceLink[]> {
  const primary = new Map((await repo.primaryDomains()).map((d) => [d.spaceId, d.host]));
  return spaces.map((space) => ({ space, address: spaceAddress(platformOrigin, space.slug, primary.get(space.id) ?? null) }));
}

export async function spaceLinkBySlug(repo: Repo, platformOrigin: string, slug: string): Promise<SpaceLink | null> {
  const space = await repo.spaceBySlug(slug);
  return space ? ((await spaceLinks(repo, platformOrigin, [space]))[0] ?? null) : null;
}
