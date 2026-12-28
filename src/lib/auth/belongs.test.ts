import { afterEach, describe, expect, it, vi } from 'vitest';
import { createFakeRepo } from '@/lib/data/fake/fakeRepo';
import { SEED_IDS, seedDb } from '@/lib/data/fake/seed';
import { FIDDLE_IDS, seedFiddle } from '@/lib/data/fake/seedFiddle';
import type { Role } from '@/lib/data/types';
import { canSeeSpace } from './belongs';
import { resolveViewer, type Viewer } from './viewer';

const NOW = new Date('2026-11-10T12:00:00Z');

describe('canSeeSpace', () => {
  const space = { id: 's', organizationId: 'org', slug: 's', name: 'S', status: 'draft', locale: 'en', isTest: false, libraryOn: false, frontPageText: null } as const;
  const student = { id: 'p', email: 'p@example.com', isPlatformAdmin: false };
  type Over = { space?: Viewer['space']; profile?: typeof student; role?: Role };
  const viewer = ({ space: sp = space, profile, role }: Over = {}): Viewer =>
    profile ? { space: sp, profile, role: role ?? null, displayName: 'P', avatarPath: null } : { space: sp, profile: null, role: null, displayName: null, avatarPath: null };

  const see = (v: Viewer) => canSeeSpace(createFakeRepo(seedDb(NOW)), v, NOW);

  it('live space: everyone', async () => {
    expect(await see(viewer({ space: { ...space, status: 'live' } }))).toBe(true);
  });

  it('draft or archived space: anonymous and students are kept out', async () => {
    expect(await see(viewer())).toBe(false);
    expect(await see(viewer({ profile: student }))).toBe(false);
    expect(await see(viewer({ space: { ...space, status: 'archived' }, profile: student }))).toBe(false);
  });

  it('draft space: staff and platform admins get in', async () => {
    expect(await see(viewer({ profile: student, role: 'support' }))).toBe(true);
    expect(await see(viewer({ profile: { ...student, isPlatformAdmin: true } }))).toBe(true);
  });

  it('hidden space: people who bought something stay in, visitors and strangers do not (G49)', async () => {
    const repo = createFakeRepo(seedDb(NOW));
    await repo.updateSpace(SEED_IDS.alexander, { status: 'archived' });
    const see = async (who: string | null) => canSeeSpace(repo, (await resolveViewer(repo, 'alexander', who))!, NOW);
    expect(await see(SEED_IDS.student)).toBe(true);
    expect(await see(null)).toBe(false);
    expect(await see(SEED_IDS.natashaOwner)).toBe(false);
  });
});

describe('canSeeSpace of a closed organization (G50)', () => {
  const END = new Date('2027-02-08T12:00:00Z');
  afterEach(() => void vi.useRealTimers());

  it('members until the end date, the team always, visitors and other people not', async () => {
    vi.useFakeTimers({ now: NOW });
    const repo = createFakeRepo(seedFiddle(seedDb(NOW)));
    await repo.closeOrganization(SEED_IDS.hub);
    const see = async (who: string | null, now: Date, slug = 'alexander') => canSeeSpace(repo, (await resolveViewer(repo, slug, who))!, now);
    for (const slug of ['alexander', 'discover']) {
      expect(await see(SEED_IDS.student, NOW, slug)).toBe(true);
      expect(await see(SEED_IDS.student, END, slug)).toBe(false);
      expect(await see(null, NOW, slug)).toBe(false);
      expect(await see(FIDDLE_IDS.owner, NOW, slug)).toBe(false);
      expect(await see(SEED_IDS.alexanderOwner, END, slug)).toBe(true);
      expect(await see(SEED_IDS.platformAdmin, END, slug)).toBe(true);
    }
    expect(await see(null, NOW, 'fiddle')).toBe(true);
  });

  it('the viewer carries the end date and whether the person is a member', async () => {
    vi.useFakeTimers({ now: NOW });
    const repo = createFakeRepo(seedFiddle(seedDb(NOW)));
    expect((await resolveViewer(repo, 'alexander', null))?.closing).toBeUndefined();
    await repo.closeOrganization(SEED_IDS.hub);
    expect((await resolveViewer(repo, 'alexander', null))?.closing).toEqual({ accessUntil: END, member: false });
    expect((await resolveViewer(repo, 'alexander', SEED_IDS.student))?.closing).toEqual({ accessUntil: END, member: true });
    expect((await resolveViewer(repo, 'alexander', SEED_IDS.platformAdmin, { viewAs: 'member' }))?.closing?.member).toBe(true);
  });
});
