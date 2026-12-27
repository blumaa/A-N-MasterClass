import { beforeEach, describe, expect, it } from 'vitest';
import { HUB_SLUG } from '@/config/platform';
import { createFakeRepo, type FakeRepo } from '@/lib/data/fake/fakeRepo';
import { seedDb, SEED_IDS } from '@/lib/data/fake/seed';
import { joinHub } from './join';

const NOW = new Date('2026-12-14T12:00:00Z');
let repo: FakeRepo;

beforeEach(() => {
  repo = createFakeRepo(seedDb(NOW));
});

describe('join Discover Kinbaku (G29)', () => {
  it('new email: account, hub profile and contact', async () => {
    const result = await joinHub(repo, HUB_SLUG, 'new@example.com');
    if (!result.ok) throw new Error('expected ok');
    const profile = await repo.profileByEmail('new@example.com');
    expect(result.profileId).toBe(profile?.id);
    expect(repo.db.spaceProfiles.some((p) => p.spaceId === SEED_IDS.hub && p.profileId === result.profileId)).toBe(true);
    const contact = repo.db.contacts.find((c) => c.email === 'new@example.com');
    expect([contact?.spaceId, contact?.profileId]).toEqual([SEED_IDS.hub, result.profileId]);
  });

  it('known email: no new account, sign in instead', async () => {
    await repo.createProfile('known@example.com');
    const before = repo.db.spaceProfiles.length;
    expect(await joinHub(repo, HUB_SLUG, 'known@example.com')).toEqual({ ok: false, reason: 'exists' });
    expect(repo.db.spaceProfiles.length).toBe(before);
  });

  it('no hub space: refuses', async () => {
    repo.db.spaces = repo.db.spaces.filter((s) => s.slug !== HUB_SLUG);
    expect(await joinHub(repo, HUB_SLUG, 'new@example.com')).toEqual({ ok: false, reason: 'closed' });
  });
});
