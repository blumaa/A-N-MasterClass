// Member data export, leaving and delete (G25, G46). Export = the viewer's own data in this space. Leave = the
// profile in this organization with all its spaces. Delete = the login and every organization. Orders stay for the
// seller's records without the profile link. DB triggers queue the member's files (storage_trash).
import type { Viewer } from '@/lib/auth/viewer';
import type { CommandFailure } from '@/lib/data/commandResult';
import type { MemberSpaceData, Repo } from '@/lib/data/repo';

export type LeaveResult = { ok: true } | CommandFailure;

export const ADMIN_CANNOT_LEAVE = 'This login runs a space. Hand it to another admin first.';
/** Names no other site: the subscription may be in one this site knows nothing about. */
export const STILL_PAYING = 'This login still has a running subscription or payment plan. Cancel it or ask the team there, then try again.';

/** The viewer's data in this space, or null for a visitor. */
export async function exportMyData(repo: Repo, viewer: Viewer): Promise<MemberSpaceData | null> {
  if (!viewer.profile) return null;
  return repo.memberSpaceData(viewer.space.id, viewer.profile.id);
}

const invalid = (message: string): CommandFailure => ({ ok: false, error: 'invalid', message });

/** A running subscription would go on charging someone who can no longer sign in to stop it. */
async function isPaying(repo: Repo, organizationId: string, profileId: string): Promise<boolean> {
  const spaces = await repo.organizationSpaces(organizationId);
  const subscriptions = await Promise.all([organizationId, ...spaces.map((s) => s.id)].map((id) => repo.subscriptionsForProfile(id, profileId)));
  return subscriptions.flat().some((s) => s.status === 'active' || s.status === 'past_due');
}

/** Erases the viewer from this organization with all its spaces. The login stays. */
export async function leaveOrganization(repo: Repo, viewer: Viewer): Promise<LeaveResult> {
  if (!viewer.profile) return { ok: false, error: 'forbidden' };
  const { organizationId } = viewer.space;
  const { id } = viewer.profile;
  if ((await repo.ownedSpaces(id)).some((s) => s.organizationId === organizationId)) return invalid(ADMIN_CANNOT_LEAVE);
  if (await isPaying(repo, organizationId, id)) return invalid(STILL_PAYING);
  await repo.eraseMemberOrganization(organizationId, id);
  return { ok: true };
}

/** Erases the viewer from every organization, then the login. Needs the service repo: it reads the other organizations. */
export async function deleteLogin(repo: Repo, viewer: Viewer): Promise<LeaveResult> {
  if (!viewer.profile) return { ok: false, error: 'forbidden' };
  const { id, isPlatformAdmin } = viewer.profile;
  if (isPlatformAdmin || (await repo.ownedSpaces(id)).length > 0) return invalid(ADMIN_CANNOT_LEAVE);
  const organizations = await repo.organizationsOf(id);
  const paying = await Promise.all(organizations.map((o) => isPaying(repo, o, id)));
  if (paying.includes(true)) return invalid(STILL_PAYING);
  for (const organization of organizations) await repo.eraseMemberOrganization(organization, id);
  await repo.deleteAccount(id);
  return { ok: true };
}
