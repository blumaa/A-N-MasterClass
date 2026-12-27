// How one space shows on the front page of its organization (G48): its text and which products are listed.
// Its own admin decides; other admins of the organization do not. The hub has no such part.
import { isHubSpace } from '@/config/platform';
import { viewerCan, type Viewer } from '@/lib/auth/viewer';
import type { Repo } from '@/lib/data/repo';
import type { Product } from '@/lib/data/types';
import type { FrontPageCommand } from '../frontPageForms';
import { isCatalogKind } from './catalog';
import { guarded, type PlatformResult } from './result';

export type OwnFrontPage = { text: string | null; products: Pick<Product, 'id' | 'kind' | 'title' | 'onFrontPage'>[] };

const runsSpace = (viewer: Viewer | null): viewer is Viewer => !!viewer && !isHubSpace(viewer.space) && viewerCan(viewer, 'settings.manage');

const listable = async (repo: Repo, spaceId: string): Promise<Product[]> =>
  (await repo.products(spaceId)).filter((p) => p.status === 'published' && isCatalogKind(p.kind));

export async function ownFrontPage(repo: Repo, viewer: Viewer | null): Promise<OwnFrontPage | null> {
  if (!runsSpace(viewer)) return null;
  const products = await listable(repo, viewer.space.id);
  return {
    text: viewer.space.frontPageText,
    products: products.map(({ id, kind, title, onFrontPage }) => ({ id, kind, title, onFrontPage })),
  };
}

export async function runFrontPageCommand(repo: Repo, viewer: Viewer | null, command: FrontPageCommand): Promise<PlatformResult> {
  if (!runsSpace(viewer)) return { ok: false, error: 'forbidden' };
  const { id } = viewer.space;
  return guarded(async () => {
    if (command.op === 'setText') {
      await repo.updateSpace(id, { frontPageText: command.text });
      return { ok: true };
    }
    if (!(await listable(repo, id)).some((p) => p.id === command.productId)) return { ok: false, error: 'not_found' };
    await repo.updateProduct(command.productId, { onFrontPage: command.on });
    return { ok: true };
  });
}
