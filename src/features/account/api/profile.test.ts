import { beforeEach, describe, expect, it } from 'vitest';
import { resolveViewer, type Viewer } from '@/lib/auth/viewer';
import { createFakeRepo, type FakeRepo } from '@/lib/data/fake/fakeRepo';
import { SEED_IDS, seedDb } from '@/lib/data/fake/seed';
import { chooseName, myProfile, saveMyProfile } from './profile';

const NOW = new Date('2026-11-10T12:00:00Z');
const { alexander, student } = SEED_IDS;
let repo: FakeRepo;

beforeEach(() => {
  repo = createFakeRepo(seedDb(NOW));
});

const as = async (profileId: string | null, space = 'alexander'): Promise<Viewer> =>
  (await resolveViewer(repo, space, profileId))!;

/** No profile and in no space, like an account just made. */
const forget = (profileId: string) => {
  repo.db.personProfiles = repo.db.personProfiles.filter((p) => p.profileId !== profileId);
  repo.db.spaceProfiles = repo.db.spaceProfiles.filter((p) => p.profileId !== profileId);
};
const inSpace = (profileId: string, spaceId: string) =>
  repo.db.spaceProfiles.some((p) => p.spaceId === spaceId && p.profileId === profileId);

const AVATAR = `${alexander}/avatars/${student}/a-me.png`;

describe('myProfile', () => {
  it('is the viewer profile', async () => {
    expect(await myProfile(repo, await as(student))).toEqual({
      organizationId: SEED_IDS.hub,
      profileId: student,
      displayName: 'Robin (student)',
      avatarPath: null,
      bio: null,
    });
  });

  it('is null for a visitor', async () => {
    expect(await myProfile(repo, await as(null))).toBeNull();
  });

  it('falls back to the viewer name when they have no profile yet', async () => {
    forget(student);
    expect(await myProfile(repo, await as(student))).toMatchObject({ displayName: 'student@example.test', bio: null });
  });
});

describe('saveMyProfile', () => {
  it('saves name, bio and avatar, trimmed; blank bio becomes null', async () => {
    const viewer = await as(student);
    expect(await saveMyProfile(repo, viewer, { displayName: '  Robin K ', bio: '  ', avatarPath: AVATAR })).toEqual({ ok: true });
    expect(await myProfile(repo, viewer)).toMatchObject({ displayName: 'Robin K', bio: null, avatarPath: AVATAR });
  });

  it('is the same in every space', async () => {
    await saveMyProfile(repo, await as(student), { displayName: 'Robin K', bio: 'Hi', avatarPath: null });
    expect(await myProfile(repo, await as(student, 'natasha'))).toMatchObject({ displayName: 'Robin K', bio: 'Hi' });
  });

  it('creates the profile when there is none yet', async () => {
    forget(student);
    const viewer = await as(student);
    expect(await saveMyProfile(repo, viewer, { displayName: 'Robin', bio: 'Hi', avatarPath: null })).toEqual({ ok: true });
    expect(await myProfile(repo, viewer)).toMatchObject({ displayName: 'Robin', bio: 'Hi' });
  });

  it('puts staff in their space and anyone in Discover, never a stranger in a closed space', async () => {
    const input = { displayName: 'New', bio: null, avatarPath: null };
    for (const id of [SEED_IDS.assistant, student]) forget(id);
    await saveMyProfile(repo, await as(SEED_IDS.assistant), input);
    expect(inSpace(SEED_IDS.assistant, alexander)).toBe(true);
    await saveMyProfile(repo, await as(student, 'natasha'), input);
    expect(inSpace(student, SEED_IDS.natasha)).toBe(false);
    await saveMyProfile(repo, await as(student, 'discover'), input);
    expect(inSpace(student, SEED_IDS.hub)).toBe(true);
  });

  it('keeps a photo uploaded from another space', async () => {
    const viewer = await as(student, 'natasha');
    expect(await saveMyProfile(repo, viewer, { displayName: 'Robin', bio: null, avatarPath: AVATAR })).toEqual({ ok: true });
  });

  it('forbids visitors', async () => {
    expect(await saveMyProfile(repo, await as(null), { displayName: 'X', bio: null, avatarPath: null })).toEqual({
      ok: false,
      error: 'forbidden',
    });
  });

  it.each([
    [{ displayName: '   ' }, 'Enter a name.'],
    [{ displayName: 'x'.repeat(81) }, 'Name must be 80 characters or fewer.'],
    [{ bio: 'x'.repeat(1001) }, 'Bio must be 1000 characters or fewer.'],
    [{ avatarPath: `${alexander}/avatars/${SEED_IDS.assistant}/a.png` }, 'Upload the image again.'],
    [{ avatarPath: `${alexander}/site/a.png` }, 'Upload the image again.'],
  ])('refuses %o', async (patch, message) => {
    const input = { displayName: 'Robin', bio: null, avatarPath: null, ...patch };
    expect(await saveMyProfile(repo, await as(student), input)).toEqual({ ok: false, error: 'invalid', message });
  });
});

describe('chooseName (first visit)', () => {
  it('makes the profile and a contact of the organization', async () => {
    const { id, email } = await repo.createProfile('new@example.test');
    expect(await chooseName(repo, repo, await as(id, 'discover'), ' Ana ')).toEqual({ ok: true });
    expect(await repo.personProfile(SEED_IDS.hub, id)).toMatchObject({ displayName: 'Ana' });
    expect(inSpace(id, SEED_IDS.hub)).toBe(true);
    expect(repo.db.contacts).toContainEqual(expect.objectContaining({ spaceId: SEED_IDS.hub, email, profileId: id }));
  });

  it('no name: no profile, no contact', async () => {
    const { id, email } = await repo.createProfile('new@example.test');
    expect((await chooseName(repo, repo, await as(id, 'discover'), ' ')).ok).toBe(false);
    expect(await repo.personProfile(SEED_IDS.hub, id)).toBeNull();
    expect(repo.db.contacts.some((c) => c.email === email)).toBe(false);
  });

  it('a visitor cannot', async () => {
    expect(await chooseName(repo, repo, await as(null, 'discover'), 'Ana')).toMatchObject({ error: 'forbidden' });
  });
});
