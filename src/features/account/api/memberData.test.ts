import { beforeEach, describe, expect, it } from 'vitest';
import { resolveViewer, type Viewer } from '@/lib/auth/viewer';
import { createFakeRepo, type FakeRepo } from '@/lib/data/fake/fakeRepo';
import { SEED_IDS, seedDb } from '@/lib/data/fake/seed';
import { ADMIN_CANNOT_LEAVE, deleteLogin, exportMyData, leaveOrganization, STILL_PAYING } from './memberData';

const NOW = new Date('2026-11-12T12:00:00Z');
const { hub, alexander, student, alexanderOwner, platformAdmin } = SEED_IDS;
let repo: FakeRepo;

beforeEach(() => {
  repo = createFakeRepo(seedDb(NOW));
});

const as = async (profileId: string | null, space = 'alexander'): Promise<Viewer> =>
  (await resolveViewer(repo, space, profileId))!;

describe('exportMyData', () => {
  it('is the member data of this space', async () => {
    const data = await exportMyData(repo, await as(student));
    expect(data).toMatchObject({ account: { email: 'student@example.test' } });
  });

  it('is null for a visitor', async () => {
    expect(await exportMyData(repo, await as(null))).toBeNull();
  });
});

const subscribe = async (spaceId: string, status: 'active' | 'past_due' | 'cancelled') => {
  const sub = await repo.createSubscription({
    spaceId, offerId: 'o', email: 'student@example.test', kind: 'subscription', provider: 'paypal', providerSubscriptionId: `I-${spaceId}`,
    amountCents: 900, currency: 'EUR', billingInterval: 'month', trialDays: null, installments: null, livemode: false,
    waiverVersion: 'v', waiverAcceptedAt: NOW, marketingConsent: false,
  });
  return repo.updateSubscription(sub.id, { status, profileId: student });
};
const folk = async (): Promise<string> => {
  const other = await repo.createOrganization({ slug: 'folk', name: 'Folk' });
  await repo.ensureSpaceProfile({ spaceId: other, profileId: student, displayName: 'Fiddler' });
  return other;
};

describe('leaveOrganization', () => {
  it('is forbidden for a visitor', async () => {
    expect(await leaveOrganization(repo, await as(null))).toEqual({ ok: false, error: 'forbidden' });
  });

  it.each(['alexander', 'natasha', 'discover'])('refuses an admin of one of its spaces, from %s', async (space) => {
    expect(await leaveOrganization(repo, await as(alexanderOwner, space))).toEqual({ ok: false, error: 'invalid', message: ADMIN_CANNOT_LEAVE });
    expect(repo.db.members.some((m) => m.spaceId === alexander && m.profileId === alexanderOwner)).toBe(true);
  });

  it.each(['active', 'past_due'] as const)('refuses while a subscription is %s in any of its spaces', async (status) => {
    await subscribe(alexander, status);
    expect(await leaveOrganization(repo, await as(student, 'discover'))).toEqual({ ok: false, error: 'invalid', message: STILL_PAYING });
    expect(await repo.personProfile(hub, student)).not.toBeNull();
  });

  it('a cancelled subscription, or one in another organization, does not matter', async () => {
    await subscribe(alexander, 'cancelled');
    await subscribe(await folk(), 'active');
    expect(await leaveOrganization(repo, await as(student))).toEqual({ ok: true });
  });

  it('erases every space of this organization; the login and the other organization stay', async () => {
    const other = await folk();
    expect(await leaveOrganization(repo, await as(student))).toEqual({ ok: true });
    expect(await repo.organizationsOf(student)).toEqual([other]);
    expect(await repo.profile(student)).not.toBeNull();
  });

  it('keeps the login also when it was the only organization', async () => {
    await leaveOrganization(repo, await as(student));
    expect(await repo.organizationsOf(student)).toEqual([]);
    expect(await repo.profile(student)).not.toBeNull();
  });
});

describe('deleteLogin', () => {
  it('is forbidden for a visitor', async () => {
    expect(await deleteLogin(repo, await as(null))).toEqual({ ok: false, error: 'forbidden' });
  });

  it.each([alexanderOwner, platformAdmin])('refuses someone who runs a space or the platform', async (id) => {
    expect(await deleteLogin(repo, await as(id))).toEqual({ ok: false, error: 'invalid', message: ADMIN_CANNOT_LEAVE });
    expect(await repo.profile(id)).not.toBeNull();
  });

  it('refuses while a subscription runs anywhere, and erases nothing', async () => {
    await subscribe(await folk(), 'active');
    expect(await deleteLogin(repo, await as(student))).toEqual({ ok: false, error: 'invalid', message: STILL_PAYING });
    expect(await repo.organizationsOf(student)).toHaveLength(2);
  });

  it('erases every organization and the login', async () => {
    await folk();
    expect(await deleteLogin(repo, await as(student))).toEqual({ ok: true });
    expect(await repo.organizationsOf(student)).toEqual([]);
    expect(await repo.profile(student)).toBeNull();
  });
});
