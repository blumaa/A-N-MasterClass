// Platform people DAL (G1): platform admins. The caller checks for one;
// set_platform_role checks it again and refuses changing your own role, so one admin always stays.
// No email provider yet: adding a person, or asking again, answers with a one-time platform sign-in
// link to hand over. Each new link cancels that person's older unused platform links.
import { replaceClaimLink } from '@/lib/auth/claimLinks';
import type { Repo } from '@/lib/data/repo';
import type { Profile, Space } from '@/lib/data/types';
import { accountStatus, type AccountStatus } from '../accountStatus';
import type { PeopleCommand } from '../forms';
import { guarded, type PlatformResult } from './result';

/** profile.isPlatformAdmin false: an account that was removed, or never added. */
export type PlatformPerson = { profile: Profile; status: AccountStatus; spaces: Space[] };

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
    status: accountStatus(stateOf.get(profile.id), now),
    spaces: owners.filter((o) => o.profileId === profile.id).flatMap((o) => spaceOf.get(o.spaceId) ?? []),
  }));
}

/** Every platform admin. */
export const platformPeople = async (repo: Repo, now: Date): Promise<PlatformPerson[]> => withStatus(repo, await repo.platformPeople(), now);

/** null: no such account. */
export async function platformPerson(repo: Repo, profileId: string, now: Date): Promise<PlatformPerson | null> {
  const profile = await repo.profile(profileId);
  return profile ? ((await withStatus(repo, [profile], now))[0] ?? null) : null;
}

/** actorId: the signed-in platform admin (the live DB reads auth.uid()). */
export function runPeopleCommand(repo: Repo, command: PeopleCommand, actorId: string, now: Date): Promise<PlatformResult> {
  return guarded(async () => {
    switch (command.op) {
      case 'addPerson': {
        if (!(await repo.profileByEmail(command.email))) await repo.createProfile(command.email);
        const id = await repo.setPlatformAdmin({ email: command.email, isAdmin: true, actorId });
        return id ? { ok: true, claimToken: await platformLink(repo, id, now) } : NOT_FOUND;
      }
      case 'setAdmin':
        return (await repo.setPlatformAdmin({ email: command.email, isAdmin: command.on, actorId })) ? { ok: true } : NOT_FOUND;
      case 'personLink': {
        const profile = await repo.profile(command.profileId);
        if (!profile || !profile.isPlatformAdmin) return NOT_FOUND;
        return { ok: true, claimToken: await platformLink(repo, profile.id, now) };
      }
    }
  });
}
