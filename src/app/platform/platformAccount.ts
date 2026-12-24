// Who the platform top bar shows: signed-in person, with their platform role if any.
import 'server-only';
import { PLATFORM_ROLE_LABELS } from '@/features/platform/platformRoles';
import { currentPlatformUser } from '@/lib/auth/currentViewer';
import { getRepo } from '@/lib/data/getRepo';

export async function platformAccount(profileId: string | null) {
  if (!profileId) return null;
  const user = await currentPlatformUser();
  if (user) return { email: user.profile.email, roleLabel: PLATFORM_ROLE_LABELS[user.role] };
  const profile = await getRepo().profile(profileId);
  return profile ? { email: profile.email, roleLabel: null } : null;
}
