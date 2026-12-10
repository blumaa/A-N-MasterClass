// Display names for platform roles, shared by the people list and the role selects.
import type { PlatformRole, Profile } from '@/lib/data/types';

export const PLATFORM_ROLE_LABELS: Record<PlatformRole, string> = {
  admin: 'Super admin',
  creator: 'Creator',
};

export const platformRoleOf = (p: Profile): PlatformRole | null => (p.isPlatformAdmin ? 'admin' : p.isCreator ? 'creator' : null);
