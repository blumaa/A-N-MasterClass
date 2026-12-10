// Platform user (G1): a profile with a platform role (profiles.is_platform_admin = super admin,
// is_creator = creator). Pure over Repo; the session lookup lives in currentViewer.ts. RLS
// (is_platform_admin(), is_creator()) enforces the same flags in the database.
import type { Repo } from '@/lib/data/repo';
import type { PlatformRole, Profile } from '@/lib/data/types';

export type PlatformUser = { profile: Profile; role: PlatformRole };

export async function asPlatformUser(repo: Repo, profileId: string | null): Promise<PlatformUser | null> {
  const profile = profileId ? await repo.profile(profileId) : null;
  if (profile?.isPlatformAdmin) return { profile, role: 'admin' };
  if (profile?.isCreator) return { profile, role: 'creator' };
  return null;
}
