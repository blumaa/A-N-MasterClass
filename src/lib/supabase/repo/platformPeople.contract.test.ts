// Platform people Supabase repo against the linked project, signed in as a super admin, then as a
// creator (both RPCs read auth.uid()). Gates are covered by 400/410 SQL tests.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ConstraintError, SELF_ROLE } from '@/lib/data/errors';
import { createPlatformPeopleRepo, type PlatformPeopleRepo } from './platformPeople';
import { contractEnabled, createContractSpace, type ContractSpace } from './testing/contractSpace';

describe.skipIf(!contractEnabled)('platform people repo (Supabase contract)', () => {
  let fx: ContractSpace;
  let asBoss: PlatformPeopleRepo, asMaker: PlatformPeopleRepo;
  let boss: string, maker: string;
  const slug = `pp-own-${Date.now().toString(36)}`;

  beforeAll(async () => {
    fx = await createContractSpace('ppeople');
    [boss, maker] = await Promise.all([fx.newUser('boss'), fx.newUser('maker')]);
    const up = await fx.admin.from('profiles').update({ is_platform_admin: true }).eq('id', boss);
    if (up.error) throw up.error;
    const [b, m] = await Promise.all([fx.signIn('boss', boss), fx.signIn('maker', maker)]);
    asBoss = createPlatformPeopleRepo({ db: async () => b, admin: () => fx.admin });
    asMaker = createPlatformPeopleRepo({ db: async () => m, admin: () => fx.admin });
  });

  afterAll(async () => {
    await fx?.admin.from('spaces').delete().eq('slug', slug);
    await fx?.admin.from('profiles').update({ is_platform_admin: false, is_creator: false }).in('id', [boss, maker]);
    await fx?.cleanup();
  });

  it('sets roles by email, lists them, refuses own role', async () => {
    const actorId = boss;
    expect(await asBoss.setPlatformRole({ email: fx.email('maker').toUpperCase(), role: 'creator', actorId })).toBe(maker);
    expect(await asBoss.platformPeople()).toContainEqual({
      id: maker,
      email: fx.email('maker'),
      isPlatformAdmin: false,
      isCreator: true,
    });
    expect(await asBoss.setPlatformRole({ email: fx.email('nobody'), role: 'admin', actorId })).toBeNull();
    await expect(asBoss.setPlatformRole({ email: fx.email('boss'), role: null, actorId })).rejects.toThrow(
      new ConstraintError(SELF_ROLE),
    );
  });

  it('creator makes a draft space and sees it as owned', async () => {
    const id = await asMaker.createOwnSpace({ organizationId: fx.spaceId, slug, name: 'Own', ownerName: 'Maker', actorId: maker });
    const owned = await asMaker.ownedSpaces(maker);
    expect(owned.map((s) => [s.id, s.slug, s.status])).toEqual([[id, slug, 'draft']]);
    expect(await asBoss.spaceOwners()).toContainEqual({ spaceId: id, profileId: maker, email: fx.email('maker') });
  });

  it('reads sign-in state and newest open link per scope', async () => {
    const expiresAt = new Date(Date.now() + 86_400_000);
    const ins = await fx.admin.from('claim_tokens').insert({
      token_hash: 'ab'.repeat(32).slice(0, 52) + Date.now().toString(16).padStart(12, '0'),
      space_id: null,
      profile_id: maker,
      expires_at: expiresAt.toISOString(),
    });
    if (ins.error) throw ins.error;
    const [state] = await asBoss.accountStates([maker], null);
    expect(state.profileId).toBe(maker);
    expect(state.lastSignInAt).toBeInstanceOf(Date);
    expect(state.linkExpiresAt?.getTime()).toBe(expiresAt.getTime());
    expect((await asBoss.accountStates([maker], fx.spaceId))[0].linkExpiresAt).toBeNull();
    expect(await asBoss.accountStates([], null)).toEqual([]);
    await expect(asMaker.accountStates([maker], null)).rejects.toThrow();
  });
});
