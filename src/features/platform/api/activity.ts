// My activity (G33): what one person has across every space they can open. Programs and coaching =
// active grant; clubs = joined; spaces = any of these, or on the team. Published products only.
// Teams count by membership row, so a super admin does not "have" every space. Dates are added in app/.
import { isHubSpace } from '@/config/platform';
import type { Repo } from '@/lib/data/repo';
import type { Product, Space } from '@/lib/data/types';
import { spaceLinks } from './addresses';

export const MY_KINDS = ['program', 'coaching', 'club'] as const;
export type MyKind = (typeof MY_KINDS)[number];
export type MyProduct = { product: Product; space: Space };
export type MySpace = { space: Space; address: string; logoPath: string | null };
export type MyThings = { spaces: MySpace[]; products: Record<MyKind, MyProduct[]> };

type Context = { platformOrigin: string; profileId: string; now: Date };

export async function myThings(repo: Repo, { platformOrigin, profileId, now }: Context): Promise<MyThings> {
  const [spaces, clubs] = await Promise.all([repo.spaces(), repo.clubsJoined(profileId)]);
  const joined = new Set(clubs.map((c) => c.clubId));
  const links = await spaceLinks(repo, platformOrigin, spaces.filter((s) => !isHubSpace(s)));
  const found = await Promise.all(
    links.map(async ({ space, address }) => {
      if (!address) return null;
      const [grants, member] = await Promise.all([repo.grants(space.id, profileId, now), repo.member(space.id, profileId)]);
      if (space.status !== 'live' && !member) return null;
      const held = new Set(grants.map((g) => g.productId));
      const [products, branding] = await Promise.all([repo.products(space.id), repo.branding(space.id)]);
      const open = products.filter((p) => p.status === 'published');
      const of = (kind: MyKind, ids: ReadonlySet<string>): MyProduct[] =>
        open.filter((p) => p.kind === kind && ids.has(p.id)).map((product) => ({ product, space }));
      const mine = { program: of('program', held), coaching: of('coaching', held), club: of('club', joined) };
      if (!member && held.size === 0 && mine.club.length === 0) return null;
      return { space, address, logoPath: branding?.logoPath ?? null, mine };
    }),
  );
  const own = found.filter((f) => f !== null);
  const all = (kind: MyKind) => own.flatMap((f) => f.mine[kind]);
  return {
    spaces: own.map(({ space, address, logoPath }) => ({ space, address, logoPath })),
    products: { program: all('program'), coaching: all('coaching'), club: all('club') },
  };
}
