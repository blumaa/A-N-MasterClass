// Progress of the held programs, each read as the person in its own space.
import { programOutline } from '@/features/programs/api/outline';
import type { LibraryItem } from '@/features/programs/api/library';
import type { MyProduct } from '@/features/platform/api/myThings';
import { viewerInSpace, type Viewer } from '@/lib/auth/viewer';
import type { Repo } from '@/lib/data/repo';
import type { Space } from '@/lib/data/types';

export type HomeProgram = { space: Space; item: LibraryItem };

export async function homePrograms(repo: Repo, viewer: Viewer, held: readonly MyProduct[], now: Date): Promise<HomeProgram[]> {
  const found = await Promise.all(
    held.map(async ({ product, space }) => {
      const there = await viewerInSpace(repo, viewer, space.id);
      const item = there && (await programOutline(repo, there, product.slug, now));
      return item ? { space, item } : null;
    }),
  );
  return found.filter((p) => p !== null);
}
