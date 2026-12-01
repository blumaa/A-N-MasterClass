// Studio Team DAL (G15, staff.manage). Invite by email: a new account gets a one-time sign-in link to
// hand over (no email provider yet); an existing account is only added (a link would sign in as
// someone else's account). The owner and yourself are never changed here. RLS checks again.
import { newClaimToken } from '@/lib/auth/claimToken';
import { ROLES } from '@/lib/auth/capabilities';
import { viewerCan, type Viewer } from '@/lib/auth/viewer';
import type { CommandFailure } from '@/lib/data/commandResult';
import { ALREADY_MEMBER, ConstraintError } from '@/lib/data/errors';
import type { Repo } from '@/lib/data/repo';
import type { StaffEntry } from '@/lib/data/types';
import type { TeamCommand } from '../forms';

/** editable: false for the owner and for the viewer's own row. */
export type TeamRow = StaffEntry & { editable: boolean };
/** claimToken: one-time sign-in link token for a newly made account. */
export type TeamResult = { ok: true; claimToken?: string } | CommandFailure;

const FORBIDDEN: TeamResult = { ok: false, error: 'forbidden' };
const invalid = (message: string): TeamResult => ({ ok: false, error: 'invalid', message });
const rank = (r: StaffEntry) => ROLES.indexOf(r.role);

export async function studioTeam(repo: Repo, viewer: Viewer): Promise<TeamRow[] | null> {
  if (!viewerCan(viewer, 'staff.manage')) return null;
  const rows = await repo.staff(viewer.space.id);
  return rows
    .toSorted((a, b) => rank(a) - rank(b) || a.displayName.localeCompare(b.displayName))
    .map((r) => ({ ...r, editable: r.role !== 'owner' && r.profileId !== viewer.profile?.id }));
}

async function invite(repo: Repo, viewer: Viewer, c: Extract<TeamCommand, { op: 'invite' }>, now: Date): Promise<TeamResult> {
  const row = { spaceId: viewer.space.id, email: c.email, role: c.role, displayName: c.displayName };
  try {
    if (await repo.addStaff(row)) return { ok: true };
    const profile = await repo.createProfile(c.email);
    await repo.addStaff(row);
    const claim = newClaimToken(now);
    await repo.createClaimToken({ tokenHash: claim.hash, spaceId: viewer.space.id, profileId: profile.id, expiresAt: claim.expiresAt, usedAt: null });
    return { ok: true, claimToken: claim.token };
  } catch (err) {
    if (err instanceof ConstraintError && err.message === ALREADY_MEMBER) return invalid('That person is already on the team.');
    throw err;
  }
}

async function change(repo: Repo, viewer: Viewer, c: Exclude<TeamCommand, { op: 'invite' }>): Promise<TeamResult> {
  const target = await repo.member(viewer.space.id, c.profileId);
  if (!target) return { ok: false, error: 'not_found' };
  if (target.role === 'owner') return invalid('The owner cannot be changed here.');
  if (target.profileId === viewer.profile?.id) return invalid('You cannot change your own role.');
  if (c.op === 'setRole') await repo.setMemberRole(viewer.space.id, c.profileId, c.role);
  else await repo.removeMember(viewer.space.id, c.profileId);
  return { ok: true };
}

export async function runTeamCommand(repo: Repo, viewer: Viewer, command: TeamCommand, now: Date): Promise<TeamResult> {
  if (!viewerCan(viewer, 'staff.manage')) return FORBIDDEN;
  return command.op === 'invite' ? invite(repo, viewer, command, now) : change(repo, viewer, command);
}
