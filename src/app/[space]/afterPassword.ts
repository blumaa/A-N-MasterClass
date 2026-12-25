// Page after "Set your password": Discover = community (G29), team = Studio (G1), else library (G4).
// /studio sends roles without programs access to their first section.
import { communityIndexHref } from '@/features/community/paths';
import type { Role } from '@/lib/data/types';
import { libraryHref, studioHref } from '@/lib/routes';

export const afterPasswordHref = ({ hub, role }: { hub: boolean; role: Role | null }): string =>
  hub ? communityIndexHref : role ? studioHref : libraryHref;
