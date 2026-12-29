// Closing repo against the linked project. Rules are covered by SQL suite 620.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { CLOSING_DAYS } from '@/lib/data/limits';
import { createClosingRepo, type ClosingRepo } from './closing';
import { contractEnabled, createContractSpace, type ContractSpace } from './testing/contractSpace';

describe.skipIf(!contractEnabled)('closing repo (Supabase contract)', () => {
  let fx: ContractSpace;
  let repo: ClosingRepo;
  let member: string;

  beforeAll(async () => {
    fx = await createContractSpace('closing');
    member = await fx.newUser('member');
    const person = await fx.admin.from('person_profiles').insert({ organization_id: fx.spaceId, profile_id: member, display_name: 'Member' });
    if (person.error) throw person.error;
    const client = await fx.signIn('member', member);
    repo = createClosingRepo({ db: async () => client, admin: () => fx.admin });
  });
  afterAll(() => fx?.cleanup());

  it('only the platform owner closes and deletes', async () => {
    await expect(repo.closeOrganization(fx.spaceId)).rejects.toThrow('platform admin required');
    await expect(repo.deleteOrganization(fx.spaceId)).rejects.toThrow('platform admin required');
    expect(await repo.organizationClosing(fx.spaceId)).toBeNull();
  });

  it('members read the end date; each person is handed out once', async () => {
    const closed = await fx.admin.from('organization_closing').insert({ organization_id: fx.spaceId });
    if (closed.error) throw closed.error;
    const row = (await repo.organizationClosing(fx.spaceId))!;
    expect(row.accessUntil.getTime() - row.closedAt.getTime()).toBe(CLOSING_DAYS * 86_400_000);
    expect((await repo.closings()).map((c) => c.organizationId)).toContain(fx.spaceId);
    expect(await repo.runningSubscriptions(fx.spaceId)).toEqual([]);
    expect(await repo.organizationPeople(fx.spaceId)).toMatchObject([{ profileId: member, displayName: 'Member', bio: null }]);
    expect(await repo.untoldPeople(fx.spaceId)).toBe(1);
    expect((await repo.claimClosingNotices(fx.spaceId, 5)).map((p) => p.profileId)).toEqual([member]);
    expect(await repo.claimClosingNotices(fx.spaceId, 5)).toEqual([]);
    await repo.releaseClosingNotice(fx.spaceId, member);
    expect(await repo.untoldPeople(fx.spaceId)).toBe(1);
  });
});
