import { beforeEach, describe, expect, it } from 'vitest';
import { emptyDb } from '@/lib/data/fake/db';
import { createFakeRepo, type FakeRepo } from '@/lib/data/fake/fakeRepo';
import { hashClaimToken } from './claimToken';
import { issueClaimLink, replaceClaimLink } from './claimLinks';

const NOW = new Date('2026-12-10T12:00:00Z');
let repo: FakeRepo;
beforeEach(() => {
  repo = createFakeRepo(emptyDb());
});

const open = () => repo.db.claimTokens.filter((t) => t.usedAt === null).map((t) => [t.profileId, t.spaceId]);

describe('claim links', () => {
  it('issue stores only the hash and keeps older links', async () => {
    const a = await issueClaimLink(repo, { spaceId: null, profileId: 'p1' }, NOW);
    const b = await issueClaimLink(repo, { spaceId: null, profileId: 'p1' }, NOW);
    expect(repo.db.claimTokens.map((t) => t.tokenHash)).toEqual([hashClaimToken(a), hashClaimToken(b)]);
  });

  it('keeps the time of a link that goes out by email, with its own life', async () => {
    await issueClaimLink(repo, { spaceId: 's1', profileId: 'p1' }, NOW);
    expect(await repo.lastEmailedLinkAt('s1', 'p1')).toBeNull();
    await issueClaimLink(repo, { spaceId: 's1', profileId: 'p1' }, NOW, { ttlMs: 1000, emailed: true });
    expect(await repo.lastEmailedLinkAt('s1', 'p1')).toEqual(NOW);
    expect(repo.db.claimTokens.at(-1)?.expiresAt).toEqual(new Date(NOW.getTime() + 1000));
  });

  it('replace cancels the unused links of that person in that scope only', async () => {
    await issueClaimLink(repo, { spaceId: null, profileId: 'p1' }, NOW);
    await issueClaimLink(repo, { spaceId: 's1', profileId: 'p1' }, NOW);
    await issueClaimLink(repo, { spaceId: null, profileId: 'p2' }, NOW);
    const fresh = await replaceClaimLink(repo, { spaceId: null, profileId: 'p1' }, NOW);
    expect(open()).toEqual([
      ['p1', 's1'],
      ['p2', null],
      ['p1', null],
    ]);
    expect(repo.db.claimTokens.at(-1)?.tokenHash).toBe(hashClaimToken(fresh));
  });
});
