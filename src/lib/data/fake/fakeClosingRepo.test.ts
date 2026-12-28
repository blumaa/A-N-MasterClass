import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MEMBERS_HAVE_ACCESS, NOT_AN_ORGANIZATION, ORGANIZATION_CLOSED, SUBSCRIPTIONS_RUNNING } from '../errors';
import { createFakeRepo, type FakeRepo } from './fakeRepo';
import { SEED_IDS, seedDb } from './seed';
import { FIDDLE_IDS, seedFiddle } from './seedFiddle';

const START = new Date('2026-12-27T12:00:00Z');
const END = new Date('2027-03-27T12:00:00Z');
const { hub, alexander, student, program, natashaOwner } = SEED_IDS;
let repo: FakeRepo;

beforeEach(() => {
  vi.useFakeTimers({ now: START });
  repo = createFakeRepo(seedFiddle(seedDb(START)));
});
afterEach(() => vi.useRealTimers());

describe('closing an organization (G50)', () => {
  it('ends all access 90 days on, in this organization only', async () => {
    const other = repo.db.grants.find((g) => g.productId === FIDDLE_IDS.program)?.expiresAt;
    await repo.closeOrganization(hub);
    expect(await repo.organizationClosing(hub)).toEqual({ organizationId: hub, closedAt: START, accessUntil: END });
    expect(await repo.organizationClosing(FIDDLE_IDS.organization)).toBeNull();
    expect((await repo.activeGrant(program, student, START))?.expiresAt).toEqual(END);
    expect(repo.db.grants.find((g) => g.productId === FIDDLE_IDS.program)?.expiresAt).toEqual(other);
  });

  it('nothing new: no person, no space in or out, no longer access', async () => {
    await repo.closeOrganization(hub);
    const person = { organizationId: hub, profileId: 'new', displayName: 'New', avatarPath: null, bio: null };
    await expect(repo.savePersonProfile(person)).rejects.toThrow(ORGANIZATION_CLOSED);
    await expect(repo.moveSpace(alexander, FIDDLE_IDS.organization)).rejects.toThrow(ORGANIZATION_CLOSED);
    await expect(repo.moveSpace(FIDDLE_IDS.space, hub)).rejects.toThrow(ORGANIZATION_CLOSED);
    await expect(repo.createSpace({ organizationId: hub, slug: 'late', name: 'Late', isTest: false })).rejects.toThrow(ORGANIZATION_CLOSED);
    await expect(repo.closeOrganization(hub)).rejects.toThrow(ORGANIZATION_CLOSED);
    await expect(repo.closeOrganization(alexander)).rejects.toThrow(NOT_AN_ORGANIZATION);
    expect((await repo.createGrant({ productId: program, profileId: natashaOwner, source: 'manual' })).expiresAt).toEqual(END);
  });

  it('hands out each person once, again after a failed mail', async () => {
    expect(await repo.claimClosingNotices(hub, 9)).toEqual([]);
    await repo.closeOrganization(hub);
    const all = await repo.untoldPeople(hub);
    const [first] = await repo.claimClosingNotices(hub, 1);
    expect(await repo.untoldPeople(hub)).toBe(all - 1);
    expect(await repo.claimClosingNotices(hub, 99)).toHaveLength(all - 1);
    await repo.releaseClosingNotice(hub, first!.profileId);
    expect(await repo.claimClosingNotices(hub, 99)).toEqual([first]);
  });

  it('deletes every row after the end date; the other organization and all logins stay', async () => {
    const keep = () => ({
      spaces: repo.db.spaces.filter((s) => s.organizationId === FIDDLE_IDS.organization),
      posts: repo.db.posts.filter((p) => repo.db.channels.some((c) => c.id === p.channelId && c.communityId === FIDDLE_IDS.community)),
      grants: repo.db.grants.filter((g) => g.productId === FIDDLE_IDS.program),
      people: repo.db.personProfiles.filter((p) => p.organizationId === FIDDLE_IDS.organization),
      logins: repo.db.profiles,
    });
    const before = structuredClone(keep());
    await repo.closeOrganization(hub);
    await expect(repo.deleteOrganization(hub)).rejects.toThrow(MEMBERS_HAVE_ACCESS);
    vi.setSystemTime(new Date(END.getTime() + 1));
    await repo.deleteOrganization(hub);
    expect(keep()).toEqual(before);
    expect(repo.db.spaces).toHaveLength(before.spaces.length);
    expect(repo.db.products.some((p) => p.spaceId === alexander || p.spaceId === hub)).toBe(false);
    expect(repo.db.personProfiles.some((p) => p.organizationId === hub)).toBe(false);
  });

  it('its people come with their email, nobody else', async () => {
    const people = await repo.organizationPeople(FIDDLE_IDS.organization);
    const own = repo.db.personProfiles.filter((p) => p.organizationId === FIDDLE_IDS.organization);
    expect(people.map((p) => p.profileId).sort()).toEqual(own.map((p) => p.profileId).sort());
    expect(people.find((p) => p.profileId === student)).toMatchObject({ displayName: 'Rob the fiddler', email: 'student@example.test' });
  });

  it('never deletes while someone is still charged', async () => {
    await repo.closeOrganization(hub);
    vi.setSystemTime(new Date(END.getTime() + 1));
    repo.db.subscriptions.push({ id: 'sub-x', spaceId: alexander, status: 'past_due' } as FakeRepo['db']['subscriptions'][number]);
    await expect(repo.deleteOrganization(hub)).rejects.toThrow(SUBSCRIPTIONS_RUNNING);
  });
});
