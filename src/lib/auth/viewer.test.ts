import { describe, expect, it } from 'vitest';
import { createFakeRepo } from '@/lib/data/fake/fakeRepo';
import { SEED_IDS, seedDb } from '@/lib/data/fake/seed';
import type { Role } from '@/lib/data/types';
import { canSeeSpace, resolveViewer, viewerInSpace, type Viewer } from './viewer';

const repo = () => createFakeRepo(seedDb(new Date('2026-11-10T12:00:00Z')));

describe('resolveViewer', () => {
  it('null when the space does not exist', async () => {
    expect(await resolveViewer(repo(), 'nobody', null)).toBeNull();
  });

  it('anonymous visitor: no profile, no role', async () => {
    const v = await resolveViewer(repo(), 'alexander', null);
    expect(v?.space.slug).toBe('alexander');
    expect(v?.profile).toBeNull();
    expect(v?.role).toBeNull();
  });

  it('staff gets role and display name of this space', async () => {
    const v = await resolveViewer(repo(), 'alexander', SEED_IDS.assistant);
    expect(v?.role).toBe('assistant');
    expect(v?.displayName).toBe('Sam (assistant)');
    expect(v?.avatarPath).toBeNull();
  });

  it('carries the member photo of this space', async () => {
    const r = repo();
    const path = `${SEED_IDS.alexander}/avatars/${SEED_IDS.student}/a.png`;
    await r.saveSpaceProfile({ spaceId: SEED_IDS.alexander, profileId: SEED_IDS.student, displayName: 'Robin', bio: null, avatarPath: path });
    expect((await resolveViewer(r, 'alexander', SEED_IDS.student))?.avatarPath).toBe(path);
    expect((await resolveViewer(r, 'natasha', SEED_IDS.student))?.avatarPath).toBeNull();
  });

  it('super admin acts as owner in every space (G1: sees and runs everything)', async () => {
    for (const slug of ['alexander', 'natasha']) {
      expect((await resolveViewer(repo(), slug, SEED_IDS.platformAdmin))?.role).toBe('owner');
    }
  });

  it('super admin viewing as member: no role, no admin power, like any signed-in person (G30)', async () => {
    const v = await resolveViewer(repo(), 'alexander', SEED_IDS.platformAdmin, { asMember: true });
    expect(v?.role).toBeNull();
    expect(v?.profile?.isPlatformAdmin).toBe(false);
    expect(v && canSeeSpace({ ...v, space: { ...v.space, status: 'draft' } })).toBe(false);
  });

  it('view as member drops the staff role of a super admin who is also staff', async () => {
    const r = repo();
    await r.addMember({ spaceId: SEED_IDS.alexander, profileId: SEED_IDS.platformAdmin, role: 'admin' });
    expect((await resolveViewer(r, 'alexander', SEED_IDS.platformAdmin, { asMember: true }))?.role).toBeNull();
  });

  it('view as member changes nothing for anyone but a super admin', async () => {
    expect((await resolveViewer(repo(), 'alexander', SEED_IDS.alexanderOwner, { asMember: true }))?.role).toBe('owner');
  });

  it('owner of one space is nobody special in the other', async () => {
    const v = await resolveViewer(repo(), 'natasha', SEED_IDS.alexanderOwner);
    expect(v?.role).toBeNull();
  });

  // Runs on every page: one wave for space + profile, one for role + own row. Never the whole roster.
  it('loads space and profile together and reads only the own space profile', async () => {
    const r = repo();
    const order: string[] = [];
    const spy = <K extends 'spaceBySlug' | 'profile'>(k: K) => {
      const orig = r[k].bind(r) as (a: string) => Promise<unknown>;
      (r as Record<K, unknown>)[k] = async (a: string) => {
        order.push(`${k}:start`);
        const out = await orig(a);
        order.push(`${k}:end`);
        return out;
      };
    };
    spy('spaceBySlug');
    spy('profile');
    r.spaceProfiles = () => Promise.reject(new Error('whole roster loaded'));
    const v = await resolveViewer(r, 'alexander', SEED_IDS.assistant);
    expect(order.slice(0, 2)).toEqual(['spaceBySlug:start', 'profile:start']);
    expect(v?.displayName).toBe('Sam (assistant)');
  });

  it('unknown profile id = anonymous (stale cookie)', async () => {
    const v = await resolveViewer(repo(), 'alexander', 'ghost');
    expect(v?.profile).toBeNull();
  });
});

describe('viewerInSpace (G30 global inbox)', () => {
  it('same space: the viewer itself; unknown space: null', async () => {
    const r = repo();
    const v = (await resolveViewer(r, 'alexander', SEED_IDS.student))!;
    expect(await viewerInSpace(r, v, SEED_IDS.alexander)).toBe(v);
    expect(await viewerInSpace(r, v, 'space-nope')).toBeNull();
  });

  it('the same person with role and name of the other space', async () => {
    const r = repo();
    const v = (await resolveViewer(r, 'natasha', SEED_IDS.alexanderOwner))!;
    expect(v.role).toBeNull();
    expect(await viewerInSpace(r, v, SEED_IDS.alexander)).toMatchObject({ space: { slug: 'alexander' }, role: 'owner', displayName: 'Alexander' });
  });

  it('view as member carries over; a plain super admin stays owner', async () => {
    const r = repo();
    const asMember = (await resolveViewer(r, 'natasha', SEED_IDS.platformAdmin, { asMember: true }))!;
    expect(await viewerInSpace(r, asMember, SEED_IDS.alexander)).toMatchObject({ role: null, profile: { isPlatformAdmin: false } });
    const admin = (await resolveViewer(r, 'natasha', SEED_IDS.platformAdmin))!;
    expect(await viewerInSpace(r, admin, SEED_IDS.alexander)).toMatchObject({ role: 'owner', profile: { isPlatformAdmin: true } });
  });
});

describe('canSeeSpace', () => {
  const space = { id: 's', slug: 's', name: 'S', status: 'draft', locale: 'en', isTest: false } as const;
  const student = { id: 'p', email: 'p@example.com', isPlatformAdmin: false, isCreator: false };
  type Over = { space?: Viewer['space']; profile?: typeof student; role?: Role };
  const viewer = ({ space: sp = space, profile, role }: Over = {}): Viewer =>
    profile ? { space: sp, profile, role: role ?? null, displayName: 'P', avatarPath: null } : { space: sp, profile: null, role: null, displayName: null, avatarPath: null };

  it('live space: everyone', () => {
    expect(canSeeSpace(viewer({ space: { ...space, status: 'live' } }))).toBe(true);
  });

  it('draft or archived space: anonymous and students are kept out', () => {
    expect(canSeeSpace(viewer())).toBe(false);
    expect(canSeeSpace(viewer({ profile: student }))).toBe(false);
    expect(canSeeSpace(viewer({ space: { ...space, status: 'archived' }, profile: student }))).toBe(false);
  });

  it('draft space: staff and platform admins get in', () => {
    expect(canSeeSpace(viewer({ profile: student, role: 'support' }))).toBe(true);
    expect(canSeeSpace(viewer({ profile: { ...student, isPlatformAdmin: true, isCreator: false } }))).toBe(true);
  });
});
