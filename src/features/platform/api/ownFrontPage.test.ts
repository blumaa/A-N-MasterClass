import { beforeEach, describe, expect, it } from 'vitest';
import { resolveViewer } from '@/lib/auth/viewer';
import { createFakeRepo, type FakeRepo } from '@/lib/data/fake/fakeRepo';
import { SEED_IDS, seedDb } from '@/lib/data/fake/seed';
import { seedSample } from '@/lib/data/fake/seedSample';
import { discoverCatalog } from './catalog';
import { ownFrontPage, runFrontPageCommand } from './ownFrontPage';

const NOW = new Date('2026-12-10T12:00:00Z');
let repo: FakeRepo;
beforeEach(() => {
  repo = createFakeRepo(seedSample(seedDb(NOW), NOW));
});

const viewer = (slug: string, profileId: string) => resolveViewer(repo, slug, profileId);
const hide = { op: 'setProduct', productId: SEED_IDS.program, on: false } as const;
const shown = async () => {
  const ctx = { organizationId: SEED_IDS.hub, platformOrigin: 'http://localhost', profileId: null, now: NOW, memberPath: () => '/x', imageSrc: (p: string) => p };
  const space = (await discoverCatalog(repo, ctx)).find((s) => s.slug === 'alexander');
  return { text: space?.text, ids: space?.tabs.flatMap((t) => t.items.map((i) => i.id)) };
};

describe('own part of the front page (G48)', () => {
  it('its admin writes the text and takes a product off; the front page follows', async () => {
    expect((await shown()).ids).toContain(SEED_IDS.program);
    const admin = () => viewer('alexander', SEED_IDS.alexanderOwner);
    expect(await runFrontPageCommand(repo, await admin(), { op: 'setText', text: 'Rope for beginners' })).toEqual({ ok: true });
    expect(await runFrontPageCommand(repo, await admin(), hide)).toEqual({ ok: true });
    expect((await shown()).text).toBe('Rope for beginners');
    expect((await shown()).ids).not.toContain(SEED_IDS.program);
    const page = await ownFrontPage(repo, await admin());
    expect(page?.text).toBe('Rope for beginners');
    expect(page?.products).toContainEqual(expect.objectContaining({ id: SEED_IDS.program, onFrontPage: false }));
  });

  it('nobody else: another admin of the organization, a member; not on the hub', async () => {
    for (const v of [
      await viewer('alexander', SEED_IDS.natashaOwner),
      await viewer('alexander', SEED_IDS.student),
      await viewer('discover', SEED_IDS.alexanderOwner),
    ]) {
      expect(await ownFrontPage(repo, v)).toBeNull();
      expect(await runFrontPageCommand(repo, v, hide)).toEqual({ ok: false, error: 'forbidden' });
    }
  });

  it('never the product of another space', async () => {
    expect(await runFrontPageCommand(repo, await viewer('natasha', SEED_IDS.natashaOwner), hide)).toEqual({ ok: false, error: 'not_found' });
  });
});
