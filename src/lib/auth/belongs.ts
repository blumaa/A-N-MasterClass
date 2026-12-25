// Does this person belong to the space (G39)? Automatic: on the team, holds something bought or given,
// or joined a published club. Same rule as Home's "your spaces" and SQL can_read_library.
import type { Repo } from '@/lib/data/repo';
import type { Viewer } from './viewer';

export async function belongsToSpace(repo: Repo, viewer: Viewer, now: Date): Promise<boolean> {
  if (!viewer.profile) return false;
  // "Use as member" is a team member looking as a member of this space.
  if (viewer.role !== null || viewer.viewAs === 'member') return true;
  const [grants, joined] = await Promise.all([
    repo.grants(viewer.space.id, viewer.profile.id, now),
    repo.clubsJoined(viewer.profile.id),
  ]);
  if (grants.length > 0) return true;
  if (joined.length === 0) return false;
  const ids = new Set(joined.map((j) => j.clubId));
  return (await repo.products(viewer.space.id)).some((p) => p.kind === 'club' && p.status === 'published' && ids.has(p.id));
}
