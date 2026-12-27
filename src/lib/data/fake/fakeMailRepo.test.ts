import { beforeEach, describe, expect, it } from 'vitest';
import { MAILBOX_NEEDS_PASSWORD, NOT_AN_ORGANIZATION } from '../errors';
import { createFakeRepo, type FakeRepo } from './fakeRepo';
import { SEED_IDS, seedDb } from './seed';
import { FIDDLE_IDS, seedFiddle } from './seedFiddle';

let repo: FakeRepo;
beforeEach(() => {
  repo = createFakeRepo(seedFiddle(seedDb()));
  repo.db.organizationMail = [];
  repo.db.mailSecrets = [];
});

const box = (organizationId: string, address = 'hello@example.test') => ({ organizationId, address, host: 'smtp.example.test', port: 465 as const });

describe('mailbox of an organization', () => {
  it('is stored per organization; the password is read apart from it', async () => {
    await repo.saveOrganizationMail(box(SEED_IDS.hub), 'first');
    expect(await repo.organizationMail(SEED_IDS.hub)).toEqual({ ...box(SEED_IDS.hub), updatedAt: expect.any(Date) });
    expect(await repo.organizationMailPassword(SEED_IDS.hub)).toBe('first');
    expect(await repo.organizationMail(FIDDLE_IDS.organization)).toBeNull();
    expect(await repo.organizationMailPassword(FIDDLE_IDS.organization)).toBeNull();
  });

  it('keeps the stored password unless a new one comes; the first save needs one', async () => {
    await expect(repo.saveOrganizationMail(box(SEED_IDS.hub), null)).rejects.toThrow(MAILBOX_NEEDS_PASSWORD);
    await repo.saveOrganizationMail(box(SEED_IDS.hub), 'first');
    await expect(repo.saveOrganizationMail(box(SEED_IDS.hub, 'new@example.test'), null)).rejects.toThrow(MAILBOX_NEEDS_PASSWORD);
    await repo.saveOrganizationMail({ ...box(SEED_IDS.hub), port: 587 }, null);
    expect(await repo.organizationMailPassword(SEED_IDS.hub)).toBe('first');
    expect((await repo.organizationMail(SEED_IDS.hub))?.port).toBe(587);
  });

  it('only organizations have one', async () => {
    await expect(repo.saveOrganizationMail(box(SEED_IDS.alexander), 'x')).rejects.toThrow(NOT_AN_ORGANIZATION);
  });

  it('knows when a person was last emailed a link in one place', async () => {
    const at = (h: number) => new Date(Date.UTC(2026, 11, 10, h));
    const link = (n: number, spaceId: string, emailedAt: Date | null) =>
      repo.createClaimToken({ tokenHash: String(n).repeat(64), spaceId, profileId: SEED_IDS.student, expiresAt: at(23), usedAt: null, emailedAt });
    expect(await repo.lastEmailedLinkAt(SEED_IDS.hub, SEED_IDS.student)).toBeNull();
    await link(1, SEED_IDS.hub, at(9));
    await link(2, SEED_IDS.hub, at(8));
    await link(3, SEED_IDS.hub, null);
    await link(4, FIDDLE_IDS.organization, at(12));
    expect(await repo.lastEmailedLinkAt(SEED_IDS.hub, SEED_IDS.student)).toEqual(at(9));
    expect(await repo.lastEmailedLinkAt(SEED_IDS.hub, SEED_IDS.natasha)).toBeNull();
  });
});
