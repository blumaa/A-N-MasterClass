// Platform admins Supabase repo against the linked project, signed in as an admin
// (set_platform_admin reads auth.uid()). Gate and self rule are covered by 400-platform-admins.test.sql.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ConstraintError, SELF_ADMIN } from '@/lib/data/errors';
import { createPlatformAdminRepo, type PlatformAdminRepo } from './platformAdmins';
import { contractEnabled, createContractSpace, type ContractSpace } from './testing/contractSpace';

describe.skipIf(!contractEnabled)('platform admin repo (Supabase contract)', () => {
  let fx: ContractSpace;
  let repo: PlatformAdminRepo;
  let boss: string, other: string;

  beforeAll(async () => {
    fx = await createContractSpace('padmin');
    [boss, other] = await Promise.all([fx.newUser('boss'), fx.newUser('other')]);
    const up = await fx.admin.from('profiles').update({ is_platform_admin: true }).eq('id', boss);
    if (up.error) throw up.error;
    const client = await fx.signIn('boss', boss);
    repo = createPlatformAdminRepo({ db: async () => client, admin: () => fx.admin });
  });

  afterAll(async () => {
    await fx?.admin.from('profiles').update({ is_platform_admin: false }).in('id', [boss, other]);
    await fx?.cleanup();
  });

  it('grants, lists and revokes by email; refuses self-removal', async () => {
    const actorId = boss;
    expect(await repo.setPlatformAdmin({ email: fx.email('other').toUpperCase(), on: true, actorId })).toBe(other);
    expect(await repo.platformAdmins()).toContainEqual({ id: other, email: fx.email('other'), isPlatformAdmin: true });
    expect(await repo.setPlatformAdmin({ email: fx.email('nobody'), on: true, actorId })).toBeNull();
    await expect(repo.setPlatformAdmin({ email: fx.email('boss'), on: false, actorId })).rejects.toThrow(
      new ConstraintError(SELF_ADMIN),
    );
    await repo.setPlatformAdmin({ email: fx.email('other'), on: false, actorId });
    expect((await repo.platformAdmins()).map((p) => p.id)).not.toContain(other);
  });
});
