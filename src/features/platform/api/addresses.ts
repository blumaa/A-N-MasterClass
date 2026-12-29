// Space addresses for platform pages (G17): main host, else <slug>.<platform host>, else the shared one (G55), else none yet.
import type { Repo } from '@/lib/data/repo';
import type { Space } from '@/lib/data/types';
import { siteAddress } from '@/lib/tenancy/organizationSite';

/** address null: the space cannot be reached yet (attach a domain). */
export type SpaceLink = { space: Space; address: string | null };

export async function spaceLinks(repo: Repo, platformOrigin: string, spaces: Space[]): Promise<SpaceLink[]> {
  const domains = await repo.primaryDomains();
  return Promise.all(spaces.map(async (space) => ({ space, address: await siteAddress(repo, platformOrigin, space, domains) })));
}

export async function spaceLinkBySlug(repo: Repo, platformOrigin: string, slug: string): Promise<SpaceLink | null> {
  const space = await repo.spaceBySlug(slug);
  return space ? ((await spaceLinks(repo, platformOrigin, [space]))[0] ?? null) : null;
}
