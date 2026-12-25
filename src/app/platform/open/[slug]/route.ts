// Open a page on a space signed in (G2 hand-off), from Discover Kinbaku: the platform session
// decides who; a one-time 60-second token signs only that person in on the space. `next` must be
// a path (no other host). Signed out: platform sign-in first, then back here.
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { spaceHandoffUrl } from '@/features/platform/api/handoff';
import { sessionProfileId } from '@/lib/auth/session';
import { getRepo } from '@/lib/data/getRepo';
import { pageLoadOnly } from '@/lib/pageLoadOnly';
import { platformDiscoverHref, platformOpenHref, platformSignInFor } from '@/lib/platformPaths';
import { safeNext } from '@/lib/routes';
import { headersOrigin } from '@/lib/tenancy/origin';

export async function GET(req: Request, ctx: RouteContext<'/platform/open/[slug]'>) {
  const routerFetch = pageLoadOnly(req);
  if (routerFetch) return routerFetch;
  const { slug } = await ctx.params;
  const next = safeNext(new URL(req.url).searchParams.get('next')) ?? '/';
  const profileId = await sessionProfileId();
  if (!profileId) redirect(platformSignInFor(platformOpenHref(slug, next)));
  const url = await spaceHandoffUrl(getRepo(), headersOrigin(await headers()), slug, profileId, new Date(), next);
  redirect(url ?? platformDiscoverHref);
}
