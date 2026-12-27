// Organizations (G45). An organization is its hub space.
import { isHubSpace } from '@/config/platform';
import type { Repo } from '@/lib/data/repo';

export type OrganizationOption = { id: string; name: string };

/** Every organization the person may see, by name. */
export const organizationOptions = async (repo: Repo): Promise<OrganizationOption[]> =>
  (await repo.spaces()).filter(isHubSpace).map(({ id, name }) => ({ id, name }));
