// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { hashClaimToken } from './claimToken';
import { createFakeRepo, type FakeRepo } from '@/lib/data/fake/fakeRepo';
import { SEED_IDS, seedDb } from '@/lib/data/fake/seed';
import { FIDDLE_IDS, seedFiddle } from '@/lib/data/fake/seedFiddle';
import type { SharedAddress } from '@/lib/tenancy/sharedAddress';
import { resolveViewer } from './viewer';

const NOW = new Date('2026-12-27T12:00:00Z');
const at = vi.hoisted(() => ({ shared: null as SharedAddress | null, repo: null as unknown }));
vi.mock('server-only', () => ({}));
vi.mock('@/lib/tenancy/sharedAddress', () => ({ sharedAddress: async () => at.shared }));
vi.mock('./currentViewer', () => ({
  currentViewer: (slug: string) => resolveViewer(at.repo as FakeRepo, slug, null),
  currentOrganization: (space: { organizationId: string }) => (at.repo as FakeRepo).spaceById(space.organizationId),
}));
const { claimHere, siteLanding, siteViewers } = await import('./siteViewers');

const SHARED = { space: 'fiddle', organization: 'old-time-fiddle' };
let repo: FakeRepo;
beforeEach(() => {
  repo = createFakeRepo(seedFiddle(seedDb(NOW)));
  at.repo = repo;
  at.shared = SHARED;
});
const viewer = async (slug: string) => (await resolveViewer(repo, slug, null))!;
const slugs = async (slug: string) => (await siteViewers(await viewer(slug))).map((v) => v?.space.slug);

describe('siteViewers', () => {
  it('shared address: space first, then organization, from either page', async () => {
    expect(await slugs('fiddle')).toEqual(['fiddle', 'old-time-fiddle']);
    expect(await slugs('old-time-fiddle')).toEqual(['fiddle', 'old-time-fiddle']);
  });

  it('own address: only itself', async () => {
    at.shared = null;
    expect(await slugs('old-time-fiddle')).toEqual(['old-time-fiddle']);
  });
});

describe('siteLanding', () => {
  it('shared: a new person chooses a name before pages of the organization only', async () => {
    const { id } = await repo.createProfile('new@example.test');
    const land = async (next: string) => siteLanding(repo, await viewer('fiddle'), id, next);
    expect(await land('/community?x=1')).toBe('/welcome?next=%2Fcommunity%3Fx%3D1');
    expect(await land('/programs/a')).toBe('/programs/a');
    at.shared = null;
    expect(await land('/community')).toBe('/community');
  });
});

describe('claimHere', () => {
  const give = (spaceId: string, token = 't') =>
    repo.createClaimToken({ spaceId, profileId: SEED_IDS.student, tokenHash: hashClaimToken(token), expiresAt: new Date(NOW.getTime() + 1000), usedAt: null });

  it('shared: takes a link of the organization, never one from elsewhere', async () => {
    await give(FIDDLE_IDS.organization);
    expect(await claimHere(repo, await viewer('fiddle'), 't', NOW)).toBe(SEED_IDS.student);
    await give(SEED_IDS.hub, 'other');
    expect(await claimHere(repo, await viewer('fiddle'), 'other', NOW)).toBeNull();
  });

  it('own address: only its own links', async () => {
    at.shared = null;
    await give(FIDDLE_IDS.organization);
    expect(await claimHere(repo, await viewer('fiddle'), 't', NOW)).toBeNull();
  });
});
