import { describe, expect, it } from 'vitest';
import { emptyDb } from '@/lib/data/fake/db';
import { createFakeRepo } from '@/lib/data/fake/fakeRepo';
import { spaceLinkBySlug, spaceLinks } from './addresses';

describe('space links', () => {
  it('gives each space its address: primary domain, else none on a vercel.app platform host', async () => {
    const repo = createFakeRepo(emptyDb());
    const organizationId = await repo.createOrganization({ slug: 'folk', name: 'Folk' });
    const fiddle = await repo.createSpace({ organizationId, slug: 'fiddle', name: 'Fiddle', isTest: false });
    const banjo = await repo.createSpace({ organizationId, slug: 'banjo', name: 'Banjo', isTest: false });
    await repo.addSpaceDomain({ host: 'old-fiddle.vercel.app', spaceId: fiddle.id, isPrimary: false });
    await repo.addSpaceDomain({ host: 'fiddle.vercel.app', spaceId: fiddle.id, isPrimary: true });

    const links = await spaceLinks(repo, 'https://masterclass.vercel.app', [fiddle, banjo]);
    expect(links.map((l) => [l.space.slug, l.address])).toEqual([
      ['fiddle', 'https://fiddle.vercel.app'],
      ['banjo', null],
    ]);
    expect((await spaceLinkBySlug(repo, 'https://masterclass.example', 'banjo'))?.address).toBe('https://banjo.masterclass.example');
    expect(await spaceLinkBySlug(repo, 'https://masterclass.example', 'nope')).toBeNull();
  });
});
