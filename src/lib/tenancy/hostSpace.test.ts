// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { createFakeRepo } from '@/lib/data/fake/fakeRepo';
import { seedDb, SEED_IDS } from '@/lib/data/fake/seed';
import { FIDDLE_IDS, seedFiddle } from '@/lib/data/fake/seedFiddle';
import { hostSpace, mainHost } from './hostSpace';

const setup = (...domains: [host: string, spaceId: string, isPrimary?: boolean][]) => {
  const repo = createFakeRepo(seedFiddle(seedDb()));
  repo.db.spaceDomains = domains.map(([host, spaceId, isPrimary = true]) => ({ host, spaceId, isPrimary }));
  return repo;
};

const HUB = SEED_IDS.hub;
const ALEX = SEED_IDS.alexander;

describe('mainHost', () => {
  const space = { id: ALEX, organizationId: HUB, slug: 'alexander' };
  const hub = { id: HUB, organizationId: HUB, slug: 'discover' };
  const primary = (host: string, spaceId: string) => ({ host, spaceId, isPrimary: true });

  it('is the free address until the organization has a domain', () => {
    expect(mainHost(space, [])).toBeNull();
    expect(mainHost(space, [primary('alex.vercel.app', ALEX), primary('kinbaku.vercel.app', HUB)])).toBe('alex.vercel.app');
    expect(mainHost(space, [primary('kinbaku.vercel.app', HUB)])).toBeNull();
  });

  it("is <name>.<domain> once the organization has one (G47)", () => {
    expect(mainHost(space, [primary('alex.vercel.app', ALEX), primary('kinbaku.com', HUB)])).toBe('alexander.kinbaku.com');
    expect(mainHost(hub, [primary('kinbaku.com', HUB)])).toBe('kinbaku.com');
  });

  it("keeps a space's own bought domain", () => {
    expect(mainHost(space, [primary('alexander.com', ALEX), primary('kinbaku.com', HUB)])).toBe('alexander.com');
  });
});

describe('hostSpace', () => {
  it('finds the space of an attached host with its main host', async () => {
    const repo = setup(['alex.vercel.app', ALEX], ['old.example', ALEX, false]);
    expect(await hostSpace(repo, 'alex.vercel.app')).toEqual({ slug: 'alexander', host: 'alex.vercel.app' });
    expect(await hostSpace(repo, 'old.example')).toEqual({ slug: 'alexander', host: 'alex.vercel.app' });
    expect(await hostSpace(repo, 'nobody.example')).toBeNull();
  });

  it("finds <name>.<domain> of the organization's domain", async () => {
    const repo = setup(['kinbaku.com', HUB]);
    expect(await hostSpace(repo, 'alexander.kinbaku.com')).toEqual({ slug: 'alexander', host: 'alexander.kinbaku.com' });
    expect(await hostSpace(repo, 'nobody.kinbaku.com')).toBeNull();
    expect(await hostSpace(repo, 'discover.kinbaku.com')).toBeNull();
  });

  it("never serves another organization's space under the domain", async () => {
    const repo = setup(['kinbaku.com', HUB]);
    const fiddle = (await repo.spaceById(FIDDLE_IDS.space))!;
    expect(await hostSpace(repo, `${fiddle.slug}.kinbaku.com`)).toBeNull();
  });

  it('a space domain carries no other spaces', async () => {
    expect(await hostSpace(setup(['alexander.com', ALEX]), 'natasha.alexander.com')).toBeNull();
  });
});
