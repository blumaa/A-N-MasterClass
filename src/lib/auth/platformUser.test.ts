import { describe, expect, it } from 'vitest';
import { emptyDb } from '@/lib/data/fake/db';
import { createFakeRepo } from '@/lib/data/fake/fakeRepo';
import { asPlatformUser } from './platformUser';

describe('asPlatformUser', () => {
  it('returns the profile with its platform role, or null without one', async () => {
    const repo = createFakeRepo(emptyDb());
    const admin = await repo.createProfile('root@example.com');
    const maker = await repo.createProfile('maker@example.com');
    const user = await repo.createProfile('user@example.com');
    repo.db.profiles.find((p) => p.id === admin.id)!.isPlatformAdmin = true;
    repo.db.profiles.find((p) => p.id === maker.id)!.isCreator = true;

    expect((await asPlatformUser(repo, admin.id))?.role).toBe('admin');
    expect((await asPlatformUser(repo, maker.id))?.role).toBe('creator');
    expect((await asPlatformUser(repo, maker.id))?.profile.id).toBe(maker.id);
    expect(await asPlatformUser(repo, user.id)).toBeNull();
    expect(await asPlatformUser(repo, null)).toBeNull();
  });
});
