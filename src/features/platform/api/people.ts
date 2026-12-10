// Platform people DAL (G1): super admins and creators. The caller checks the super admin role;
// set_platform_role checks it again and refuses changing your own role, so one admin always stays.
// No email provider yet: adding a person, or asking again, answers with a one-time platform sign-in
// link to hand over. Each new link cancels that person's older unused platform links.
import { replaceClaimLink } from '@/lib/auth/claimLinks';
import type { Repo } from '@/lib/data/repo';
import type { PlatformRole, Profile, Space } from '@/lib/data/types';
import { accountStatus, type AccountStatus } from '../accountStatus';
import type { PeopleCommand } from '../forms';
import { platformRoleOf } from '../platformRoles';
import { guarded, type PlatformResult } from './result';

/** role null: an account with no platform role (removed, or never added). */
export type PlatformPerson = { profile: Profile; role: PlatformRole | null; status: AccountStatus; spaces: Space[] };
export type PlatformPersonRow = PlatformPerson & { role: PlatformRole };

const NOT_FOUND: PlatformResult = { ok: false, error: 'not_found' };

const platformLink = (repo: Repo, profileId: string, now: Date) => replaceClaimLink(repo, { spaceId: null, profileId }, now);

/** People, their sign-in status and the spaces they own. */
async function withStatus(repo: Repo, people: Profile[], now: Date): Promise<PlatformPerson[]> {
  const ids = people.map((p) => p.id);
  const [states, owners, spaces] = await Promise.all([repo.accountStates(ids, null), repo.spaceOwners(), repo.spaces()]);
  const stateOf = new Map(states.map((s) => [s.profileId, s]));
  const spaceOf = new Map(spaces.map((s) => [s.id, s]));
  return people.map((profile) => ({
    profile,
    role: platformRoleOf(profile),
    status: accountStatus(stateOf.get(profile.id), now),
    spaces: owners.filter((o) => o.profileId === profile.id).flatMap((o) => spaceOf.get(o.spaceId) ?? []),
  }));
}

const hasRole = (p: PlatformPerson): p is PlatformPersonRow => p.role !== null;

/** Everyone with a platform role. */
export async function platformPeople(repo: Repo, now: Date): Promise<PlatformPersonRow[]> {
  return (await withStatus(repo, await repo.platformPeople(), now)).filter(hasRole);
}

/** null: no such account. */
export async function platformPerson(repo: Repo, profileId: string, now: Date): Promise<PlatformPerson | null> {
  const profile = await repo.profile(profileId);
  return profile ? ((await withStatus(repo, [profile], now))[0] ?? null) : null;
}

/** actorId: the signed-in super admin (the live DB reads auth.uid()). */
export function runPeopleCommand(repo: Repo, command: PeopleCommand, actorId: string, now: Date): Promise<PlatformResult> {
  return guarded(async () => {
    switch (command.op) {
      case 'addPerson': {
        if (!(await repo.profileByEmail(command.email))) await repo.createProfile(command.email);
        const id = await repo.setPlatformRole({ email: command.email, role: command.role, actorId });
        return id ? { ok: true, claimToken: await platformLink(repo, id, now) } : NOT_FOUND;
      }
      case 'setRole':
        return (await repo.setPlatformRole({ email: command.email, role: command.role, actorId })) ? { ok: true } : NOT_FOUND;
      case 'personLink': {
        const profile = await repo.profile(command.profileId);
        if (!profile || !platformRoleOf(profile)) return NOT_FOUND;
        return { ok: true, claimToken: await platformLink(repo, profile.id, now) };
      }
    }
  });
}
