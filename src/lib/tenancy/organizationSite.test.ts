import { describe, expect, it } from 'vitest';
import { createFakeRepo } from '@/lib/data/fake/fakeRepo';
import { SEED_IDS, seedDb } from '@/lib/data/fake/seed';
import { FIDDLE_IDS, seedFiddle } from '@/lib/data/fake/seedFiddle';
import { organizationSite } from './organizationSite';

const repo = createFakeRepo(seedFiddle(seedDb(new Date('2026-12-27T12:00:00Z'))));

describe('organizationSite', () => {
  it('each organization has its own name and address', async () => {
    expect(await organizationSite(repo, 'http://localhost:3000', SEED_IDS.hub)).toEqual({
      name: 'Discover Kinbaku',
      origin: 'http://discover.localhost:3000',
    });
    expect((await organizationSite(repo, 'http://localhost:3000', FIDDLE_IDS.organization))?.origin).toBe('http://old-time-fiddle.localhost:3000');
  });

  it('no address yet, or no such organization: null', async () => {
    expect(await organizationSite(repo, 'https://x.vercel.app', FIDDLE_IDS.organization)).toBeNull();
    expect(await organizationSite(repo, 'http://localhost:3000', 'nope')).toBeNull();
  });

  it('shares the address of its only space with one (G55); a platform with subdomains gives it its own', async () => {
    const shared = createFakeRepo(seedFiddle(seedDb(new Date('2026-12-27T12:00:00Z'))));
    shared.db.spaceDomains = [{ host: 'fiddle.vercel.app', spaceId: FIDDLE_IDS.space, isPrimary: true }];
    expect((await organizationSite(shared, 'https://x.vercel.app', FIDDLE_IDS.organization))?.origin).toBe('https://fiddle.vercel.app');
    expect((await organizationSite(shared, 'http://localhost:3000', FIDDLE_IDS.organization))?.origin).toBe('http://old-time-fiddle.localhost:3000');
  });
});
