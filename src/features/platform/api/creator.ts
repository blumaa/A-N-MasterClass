// Creator DAL (G1): a creator makes and runs own spaces (owner = self), no limit, and sets them Live
// without review. The caller checks the creator (or super admin) role; create_own_space and RLS
// (settings.manage) check again.
import type { Repo } from '@/lib/data/repo';
import type { Space } from '@/lib/data/types';
import type { CreatorCommand } from '../forms';
import { guarded, type PlatformResult } from './result';

export const ownedSpaces = (repo: Repo, profileId: string): Promise<Space[]> => repo.ownedSpaces(profileId);

/** actorId: the signed-in creator (the live DB reads auth.uid()). */
export function runCreatorCommand(repo: Repo, command: CreatorCommand, actorId: string): Promise<PlatformResult> {
  return guarded(async () => {
    if (command.op === 'createOwn') {
      await repo.createOwnSpace({ organizationId: command.organizationId, slug: command.slug, name: command.name, ownerName: command.ownerName, actorId });
      return { ok: true, slug: command.slug };
    }
    const space = (await repo.ownedSpaces(actorId)).find((s) => s.slug === command.slug);
    if (!space) return { ok: false, error: 'not_found' };
    await repo.updateSpace(space.id, { status: command.status });
    return { ok: true, slug: space.slug };
  });
}
