// Member data export and delete (G25, G45). Export = the viewer's own data in this space. Delete = the
// profile in this organization with all its spaces; the login goes when no organization is left. Orders stay for the seller's
// records without the profile link. DB triggers queue the member's files (storage_trash).
import type { Viewer } from '@/lib/auth/viewer';
import type { CommandFailure } from '@/lib/data/commandResult';
import type { MemberSpaceData, Repo } from '@/lib/data/repo';

export type DeleteResult = { ok: true; accountDeleted: boolean } | CommandFailure;

export const OWNER_CANNOT_DELETE = 'Owners cannot delete their account here. Hand the space to another owner first.';

/** The viewer's data in this space, or null for a visitor. */
export async function exportMyData(repo: Repo, viewer: Viewer): Promise<MemberSpaceData | null> {
  if (!viewer.profile) return null;
  return repo.memberSpaceData(viewer.space.id, viewer.profile.id);
}

/** Erases the viewer from this organization; deletes the login when it was the last one. */
export async function deleteMyAccount(repo: Repo, viewer: Viewer): Promise<DeleteResult> {
  if (!viewer.profile) return { ok: false, error: 'forbidden' };
  const { organizationId } = viewer.space;
  const [owned, spaces] = await Promise.all([repo.ownedSpaces(viewer.profile.id), repo.organizationSpaces(organizationId)]);
  if (owned.some((o) => o.id === organizationId || spaces.some((s) => s.id === o.id))) {
    return { ok: false, error: 'invalid', message: OWNER_CANNOT_DELETE };
  }
  const erased = await repo.eraseMemberOrganization(organizationId, viewer.profile.id);
  if (erased.lastSpace) await repo.deleteAccount(viewer.profile.id);
  return { ok: true, accountDeleted: erased.lastSpace };
}
