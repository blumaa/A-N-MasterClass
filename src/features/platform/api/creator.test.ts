import { beforeEach, describe, expect, it } from 'vitest';
import { createFakeRepo, type FakeRepo } from '@/lib/data/fake/fakeRepo';
import { SEED_IDS, seedDb } from '@/lib/data/fake/seed';
import { ownedSpaces, runCreatorCommand } from './creator';

const NOW = new Date('2026-12-10T12:00:00Z');
let repo: FakeRepo;
let maker: string;
beforeEach(async () => {
  repo = createFakeRepo(seedDb(NOW));
  maker = (await repo.createProfile('maker@example.test')).id;
  await repo.setPlatformRole({ email: 'maker@example.test', role: 'creator', actorId: SEED_IDS.platformAdmin });
});

const create = { op: 'createOwn', organizationId: SEED_IDS.hub, name: 'Banjo Club', slug: 'banjo-club', ownerName: 'Maker' } as const;

describe('creator spaces', () => {
  it('creates an own draft space and lists it', async () => {
    expect(await runCreatorCommand(repo, create, maker)).toEqual({ ok: true, slug: 'banjo-club' });
    expect((await ownedSpaces(repo, maker)).map((s) => [s.slug, s.status])).toEqual([['banjo-club', 'draft']]);
  });

  it('explains a taken address', async () => {
    await runCreatorCommand(repo, create, maker);
    expect(await runCreatorCommand(repo, create, maker)).toEqual({
      ok: false,
      error: 'invalid',
      message: 'That address is already taken.',
    });
  });

  it('sets the status of an own space only', async () => {
    await runCreatorCommand(repo, create, maker);
    expect(await runCreatorCommand(repo, { op: 'setOwnStatus', slug: 'banjo-club', status: 'live' }, maker)).toEqual({
      ok: true,
      slug: 'banjo-club',
    });
    expect((await repo.spaceBySlug('banjo-club'))?.status).toBe('live');
    const other = (await repo.spaces()).find((s) => s.slug === 'alexander')!;
    expect(await runCreatorCommand(repo, { op: 'setOwnStatus', slug: other.slug, status: 'archived' }, maker)).toEqual({
      ok: false,
      error: 'not_found',
    });
    expect((await repo.spaceBySlug(other.slug))?.status).toBe(other.status);
  });
});
