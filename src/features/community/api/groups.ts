// Home (G35): community groups the person is in beyond the public ones (a space's, a club's).
import type { Viewer } from '@/lib/auth/viewer';
import type { Repo } from '@/lib/data/repo';
import { channelHref } from '../paths';
import { readableChannels } from './access';
import { channelSections } from './channelSections';
import { communityShell } from './shell';

/** of: the space or club the group belongs to. */
export type PrivateGroup = { id: string; title: string; of: string; href: string };

export async function privateGroups(repo: Repo, viewer: Viewer, now: Date): Promise<PrivateGroup[]> {
  const shell = await communityShell(repo, viewer, now);
  if (!shell || !viewer.profile) return [];
  const { community, access } = shell;
  const [levels, channels] = await Promise.all([repo.accessGroups(community.id), repo.channels(community.id)]);
  const open = new Set(levels.filter((g) => g.isDefault).map((g) => g.id));
  const own = await readableChannels(repo, access, channels.filter((c) => !open.has(c.accessGroupId)), viewer.profile.id);
  return (await channelSections(repo, community.id, own)).flatMap(({ label, channels: list }) =>
    list.map((c) => ({ id: c.id, title: c.title, of: label ?? community.title, href: channelHref(community.slug, c.id) })),
  );
}
