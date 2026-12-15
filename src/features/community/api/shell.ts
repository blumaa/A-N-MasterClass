// Shell of the sections outside the forum (G30: Events, Members, Messages, Moderation) and the top
// bar: the space's one community (G29), the viewer's access and the section flags.
import type { Viewer } from '@/lib/auth/viewer';
import type { Repo } from '@/lib/data/repo';
import type { Product } from '@/lib/data/types';
import type { CommunityAccess } from './access';
import { loadCommunity, spaceCommunity } from './feed';
import { communityNav, type CommunityNav } from './nav';

export type CommunityShell = { community: Product; access: CommunityAccess; nav: CommunityNav };

/** Null when signed out, the space has no community, or the viewer cannot read it. */
export async function communityShell(repo: Repo, viewer: Viewer, now: Date): Promise<CommunityShell | null> {
  if (!viewer.profile) return null;
  const slug = (await spaceCommunity(repo, viewer.space.id))?.slug;
  const found = slug ? await loadCommunity(repo, viewer, slug, now) : null;
  if (!found?.access.read) return null;
  const { community, access } = found;
  return { community, access, nav: await communityNav(repo, viewer, community, access, now) };
}
