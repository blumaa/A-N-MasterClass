// Progress of the held programs, each read as the person in its own space.
import { programOutline } from '@/features/programs/api/outline';
import { programHref, stepHref } from '@/features/programs/paths';
import { percent } from '@/features/programs/progress';
import type { MyProduct } from '@/features/platform/api/myThings';
import type { HomeProgram } from '@/features/platform/homeProgram';
import { viewerInSpace, type Viewer } from '@/lib/auth/viewer';
import type { Repo } from '@/lib/data/repo';
import { openSpaceHref } from '@/lib/organizationPaths';

type Options = { now: Date; imageSrc: (path: string) => string };

export async function homePrograms(repo: Repo, viewer: Viewer, held: readonly MyProduct[], { now, imageSrc }: Options): Promise<HomeProgram[]> {
  const found = await Promise.all(
    held.map(async ({ product, space }): Promise<HomeProgram | null> => {
      const there = await viewerInSpace(repo, viewer, space.id);
      const outline = there && (await programOutline(repo, there, product.slug, now));
      if (!outline) return null;
      const { completed, total, continueStepId } = outline;
      const finished = total > 0 && completed === total;
      return {
        id: product.id,
        title: product.title,
        space: space.name,
        coverSrc: product.coverPath ? imageSrc(product.coverPath) : null,
        completed,
        total,
        percent: percent(completed, total),
        state: finished ? 'finished' : completed > 0 ? 'started' : 'new',
        href: openSpaceHref(space.slug, continueStepId && !finished ? stepHref(product.slug, continueStepId) : programHref(product.slug)),
      };
    }),
  );
  return found.filter((p) => p !== null);
}
