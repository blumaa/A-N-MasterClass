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

/** Closed organization (G50): only its members get in, until the end date; its team and the platform owner always. */
export function shutOut({ closing, role, profile }: Viewer, now: Date): boolean {
  if (!closing || role !== null || profile?.isPlatformAdmin) return false;
  return !closing.member || now >= closing.accessUntil;
}

/** Site and Studio of a draft space: its team and the platform owner. Hidden (archived): also the people
 * who are in it (SQL takes_part_in). Login, claim and account pages stay open so a new admin can get in. */
export async function canSeeSpace(repo: Repo, viewer: Viewer, now: Date): Promise<boolean> {
  const { space, role, profile } = viewer;
  if (shutOut(viewer, now)) return false;
  if (space.status === 'live' || role !== null || profile?.isPlatformAdmin) return true;
  return space.status === 'archived' && belongsToSpace(repo, viewer, now);
}
