// Supabase Repo: platform people (super admins, creators). Semantics mirror
// src/lib/data/fake/fakePlatformPeopleRepo.ts; rules live in *_platform_people.sql
// (set_platform_role, create_own_space) and the profiles_read / spaces_read policies.
import type { Repo } from '@/lib/data/repo';
import { unwrap, unwrapMaybe, type RepoCtx } from './context';
import { toProfile, toSpace } from './mapCore';

const dateOrNull = (v: string | null): Date | null => (v ? new Date(v) : null);

export type PlatformPeopleRepo = Pick<
  Repo,
  'platformPeople' | 'setPlatformRole' | 'createOwnSpace' | 'createOrganization' | 'ownedSpaces' | 'accountStates' | 'spaceOwners'
>;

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
    async createOwnSpace({ organizationId, slug, name, ownerName }) {
      return unwrap(
        await (await db()).rpc('create_own_space', {
          target_organization: organizationId,
          space_slug: slug,
          space_name: name,
          owner_name: ownerName,
        }),
      );
    },
    async createOrganization({ slug, name, firstSpaceId }) {
      const args = { organization_slug: slug, organization_name: name, first_space: firstSpaceId };
      return unwrap(await (await db()).rpc('create_organization', args));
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
    async accountStates(profileIds, spaceId) {
      if (profileIds.length === 0) return [];
      const rows = unwrap(await (await db()).rpc('platform_account_states', { ids: profileIds, target_space: spaceId }));
      return rows.map((r) => ({
        profileId: r.profile_id,
        lastSignInAt: dateOrNull(r.last_sign_in_at),
        linkExpiresAt: dateOrNull(r.link_expires_at),
      }));
    },
    async spaceOwners() {
      const rows = unwrap(
        await (await db()).from('space_members').select('space_id, profile_id, profiles!inner(email)').eq('role', 'owner'),
      );
      return rows.map((r) => ({ spaceId: r.space_id, profileId: r.profile_id, email: r.profiles.email }));
    },
  };
}
