// Platform people DAL (G1): super admins and creators. The caller checks the super admin role;
// set_platform_role checks it again and refuses changing your own role, so one admin always stays.
// A new email gets an account and a one-time platform sign-in link (no email provider yet).
import { newClaimToken } from '@/lib/auth/claimToken';
import type { Repo } from '@/lib/data/repo';
import type { Profile } from '@/lib/data/types';
import type { PeopleCommand } from '../forms';
import { guarded, type PlatformResult } from './result';

const NO_ACCOUNT: PlatformResult = { ok: false, error: 'not_found' };

export const platformPeople = (repo: Repo): Promise<Profile[]> => repo.platformPeople();

/** Platform sign-in link (spaceId null): signs the person in on the platform host. */
async function platformClaim(repo: Repo, profileId: string, now: Date): Promise<string> {
  const claim = newClaimToken(now);
  await repo.createClaimToken({ tokenHash: claim.hash, spaceId: null, profileId, expiresAt: claim.expiresAt, usedAt: null });
  return claim.token;
}

/** actorId: the signed-in super admin (the live DB reads auth.uid()). */
export function runPeopleCommand(repo: Repo, command: PeopleCommand, actorId: string, now: Date): Promise<PlatformResult> {
  return guarded(async () => {
    const existing = command.op === 'addPerson' ? await repo.profileByEmail(command.email) : null;
    const created = command.op === 'addPerson' && !existing ? await repo.createProfile(command.email) : null;
    const id = await repo.setPlatformRole({ email: command.email, role: command.role, actorId });
    if (!id) return NO_ACCOUNT;
    return created ? { ok: true, claimToken: await platformClaim(repo, created.id, now) } : { ok: true };
  });
}
