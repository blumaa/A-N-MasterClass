import { describe, expect, it } from 'vitest';
import { createFakeRepo } from '@/lib/data/fake/fakeRepo';
import { SEED_IDS, seedDb } from '@/lib/data/fake/seed';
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
