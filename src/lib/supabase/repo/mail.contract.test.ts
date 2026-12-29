// Mailbox repo against the linked project. Who may read and save is covered by SQL suite 610.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { newClaimToken } from '@/lib/auth/claimToken';
import { createMailRepo, type MailRepo } from './mail';
import { contractEnabled, createContractSpace, type ContractSpace } from './testing/contractSpace';

describe.skipIf(!contractEnabled)('mailbox repo (Supabase contract)', () => {
  let fx: ContractSpace;
  let asAdmin: MailRepo, asOther: MailRepo;
  let owner: string;

  beforeAll(async () => {
    fx = await createContractSpace('mail');
    owner = await fx.newUser('owner');
    const other = await fx.newUser('other');
    const team = await fx.admin.from('space_members').insert({ space_id: fx.spaceId, profile_id: owner, role: 'owner' });
    if (team.error) throw team.error;
    const [a, b] = await Promise.all([fx.signIn('owner', owner), fx.signIn('other', other)]);
    asAdmin = createMailRepo({ db: async () => a, admin: () => fx.admin });
    asOther = createMailRepo({ db: async () => b, admin: () => fx.admin });
  });
  afterAll(() => fx?.cleanup());

  it('saves, keeps the password on null, hides the mailbox from others', async () => {
    const box = { organizationId: fx.spaceId, host: 'smtp.example.test', port: 465 as const, address: 'hello@example.test' };
    expect(await asAdmin.organizationMail(fx.spaceId)).toBeNull();
    await asAdmin.saveOrganizationMail(box, 'contract-only');
    await asAdmin.saveOrganizationMail({ ...box, port: 587 }, null);
    expect(await asAdmin.organizationMail(fx.spaceId)).toEqual({ ...box, port: 587, updatedAt: expect.any(Date) });
    expect(await asAdmin.organizationMailPassword(fx.spaceId)).toBe('contract-only');
    expect(await asOther.organizationMail(fx.spaceId)).toBeNull();
    await expect(asOther.saveOrganizationMail(box, 'x')).rejects.toThrow('admin of the organization required');
  });

  it('knows when a link was last emailed', async () => {
    expect(await asAdmin.lastEmailedLinkAt(fx.spaceId, owner)).toBeNull();
    const { hash, expiresAt } = newClaimToken(new Date());
    const emailedAt = new Date();
    const ins = await fx.admin.from('claim_tokens').insert({
      token_hash: hash, space_id: fx.spaceId, profile_id: owner, expires_at: expiresAt.toISOString(), emailed_at: emailedAt.toISOString(),
    });
    if (ins.error) throw ins.error;
    expect(await asAdmin.lastEmailedLinkAt(fx.spaceId, owner)).toEqual(emailedAt);
  });
});
