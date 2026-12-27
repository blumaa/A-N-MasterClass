import { beforeEach, describe, expect, it } from 'vitest';
import { claimAccount } from '@/lib/auth/claimAccount';
import { emptyDb } from '@/lib/data/fake/db';
import { createFakeRepo, type FakeRepo } from '@/lib/data/fake/fakeRepo';
import { hubHandoffUrl, spaceHandoffUrl, studioHandoffUrl } from './handoff';

const NOW = new Date('2026-12-12T12:00:00Z');
const ORIGIN = 'https://masterclass.example';
let repo: FakeRepo;
let spaceId: string;
let hubId: string;
beforeEach(async () => {
  repo = createFakeRepo(emptyDb());
  hubId = await repo.createOrganization({ slug: 'discover', name: 'Discover' });
  spaceId = (await repo.createSpace({ organizationId: hubId, slug: 'fiddle', name: 'Fiddle', isTest: false })).id;
});

const tokenOf = (url: string) => new URL(url).searchParams.get('token') ?? '';

describe('studio hand-off', () => {
  it('sends the person to Studio on the space address with a one-time token for that space', async () => {
    const url = await studioHandoffUrl(repo, ORIGIN, 'fiddle', 'p1', NOW);
    expect(url).toMatch(/^https:\/\/fiddle\.masterclass\.example\/handoff\?token=[\w-]+&next=%2Fstudio$/);
    expect(await claimAccount(repo, spaceId, tokenOf(url ?? ''), NOW)).toBe('p1');
    expect(await claimAccount(repo, spaceId, tokenOf(url ?? ''), NOW)).toBeNull();
  });

  it('token lives 60 seconds and works on no other space', async () => {
    const url = (await studioHandoffUrl(repo, ORIGIN, 'fiddle', 'p1', NOW)) ?? '';
    expect(await claimAccount(repo, null, tokenOf(url), NOW)).toBeNull();
    expect(await claimAccount(repo, spaceId, tokenOf(url), new Date(NOW.getTime() + 60_000))).toBeNull();
  });

  it('no url for an unknown space or one without an address', async () => {
    expect(await studioHandoffUrl(repo, ORIGIN, 'nope', 'p1', NOW)).toBeNull();
    expect(await studioHandoffUrl(repo, 'https://masterclass.vercel.app', 'fiddle', 'p1', NOW)).toBeNull();
    expect(repo.db.claimTokens).toEqual([]);
  });

  it('any page on the space: next carried through', async () => {
    const url = await spaceHandoffUrl(repo, ORIGIN, 'fiddle', 'p1', NOW, '/programs/jam');
    expect(url).toMatch(/^https:\/\/fiddle\.masterclass\.example\/handoff\?token=[\w-]+&next=%2Fprograms%2Fjam$/);
  });
});

describe('community hand-off: space to its organization (G31)', () => {
  const PLATFORM = 'https://discover.example';
  const person = { id: 'p1', displayName: 'Fiddler' };

  it('sends the person to the community on the platform host with a one-time token for the hub', async () => {
    const url = (await hubHandoffUrl(repo, PLATFORM, hubId, person, NOW, '/community')) ?? '';
    expect(url).toMatch(/^https:\/\/discover\.example\/handoff\?token=[\w-]+&next=%2Fcommunity$/);
    expect(await claimAccount(repo, spaceId, tokenOf(url), NOW)).toBeNull();
    expect(await claimAccount(repo, hubId, tokenOf(url), NOW)).toBe('p1');
    expect(await claimAccount(repo, hubId, tokenOf(url), NOW)).toBeNull();
  });

  it('gives the person a hub profile named as on the space, once', async () => {
    await hubHandoffUrl(repo, PLATFORM, hubId, person, NOW, '/community');
    await hubHandoffUrl(repo, PLATFORM, hubId, { id: 'p1', displayName: 'Other' }, NOW, '/community');
    expect((await repo.spaceProfiles(hubId)).map((p) => [p.profileId, p.displayName])).toEqual([['p1', 'Fiddler']]);
  });
});
