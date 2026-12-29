// Page after "Set your password": team on a space = Studio (G1), everyone else = Home (G35).
// /studio sends roles without programs access to their first section.
import type { Role } from '@/lib/data/types';
import { homeHref } from '@/lib/organizationPaths';
import { studioHref } from '@/lib/routes';

export const afterPasswordHref = ({ hub, role }: { hub: boolean; role: Role | null }): string =>
  role && !hub ? studioHref : homeHref(hub);
