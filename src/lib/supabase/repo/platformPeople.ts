// Supabase Repo: platform people (super admins, creators). Semantics mirror
// src/lib/data/fake/fakePlatformPeopleRepo.ts; rules live in *_platform_people.sql
// (set_platform_role, create_own_space) and the profiles_read / spaces_read policies.
import type { Repo } from '@/lib/data/repo';
import { unwrap, unwrapMaybe, type RepoCtx } from './context';
import { toProfile, toSpace } from './mapCore';

export type PlatformPeopleRepo = Pick<Repo, 'platformPeople' | 'setPlatformRole' | 'createOwnSpace' | 'ownedSpaces'>;

export function createPlatformPeopleRepo({ db }: RepoCtx): PlatformPeopleRepo {
  return {
    async platformPeople() {
      const rows = unwrap(
        await (await db()).from('profiles').select('*').or('is_platform_admin.eq.true,is_creator.eq.true').order('email'),
      );
      return rows.map(toProfile);
    },
    // actorId unused: the functions read auth.uid(). Null data = no account with the email.
    async setPlatformRole({ email, role }) {
      return unwrapMaybe(await (await db()).rpc('set_platform_role', { person_email: email, new_role: role }));
    },
    async createOwnSpace({ slug, name, ownerName }) {
      return unwrap(
        await (await db()).rpc('create_own_space', { space_slug: slug, space_name: name, owner_name: ownerName }),
      );
    },
    async ownedSpaces(profileId) {
      const rows = unwrap(
        await (await db())
          .from('spaces')
          .select('*, space_members!inner(profile_id, role)')
          .eq('space_members.profile_id', profileId)
          .eq('space_members.role', 'owner')
          .order('name'),
      );
      return rows.map(toSpace);
    },
  };
}
