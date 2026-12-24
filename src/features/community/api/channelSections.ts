// Forum side nav sections (G31): Public (default access group) first, then one heading per space
// group, by name. Channels in = the ones the viewer reads, so a heading never names a group they
// cannot see into. Only Public to show: no heading.
import type { Repo } from '@/lib/data/repo';
import type { Channel } from '@/lib/data/types';

/** One access group's channels. label null = no heading. */
export type ChannelSection = { id: string; label: string | null; channels: Channel[] };

const PUBLIC_LABEL = 'Public';

export async function channelSections(repo: Repo, communityId: string, channels: readonly Channel[]): Promise<ChannelSection[]> {
  const [groups, spaces] = await Promise.all([repo.accessGroups(communityId), repo.spaces()]);
  // Space name is the source; group title only for hidden spaces (RLS) and groups without a space.
  const names = new Map(spaces.map((s) => [s.id, s.name]));
  const sections = groups
    .map((g) => ({
      id: g.id,
      isPublic: g.isDefault,
      label: g.isDefault ? PUBLIC_LABEL : ((g.spaceId && names.get(g.spaceId)) || g.title),
      channels: channels.filter((c) => c.accessGroupId === g.id),
    }))
    .filter((s) => s.channels.length > 0)
    .toSorted((a, b) => Number(b.isPublic) - Number(a.isPublic) || a.label.localeCompare(b.label));
  const plain = sections.length === 1 && sections[0]!.isPublic;
  return sections.map(({ id, label, channels: own }) => ({ id, label: plain ? null : label, channels: own }));
}
