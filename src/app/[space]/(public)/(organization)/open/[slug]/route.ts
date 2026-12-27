// Open a page on a space of this organization signed in (G2 hand-off): the session here decides who; a
// one-time 60-second token signs only that person in on the space. `next` must be a path (no other
// host). Signed out: sign in here first, then back here.
import { redirect } from 'next/navigation';
import { memberHandoffUrl } from '@/features/platform/api/handoff';
import { getRepo } from '@/lib/data/getRepo';
import { frontPageHref, openSpaceHref } from '@/lib/organizationPaths';
import { pageLoadOnly } from '@/lib/pageLoadOnly';
import { safeNext, signInFor } from '@/lib/routes';
import { requestPlatformOrigin } from '@/lib/tenancy/requestPlatformOrigin';
import { organizationViewer } from '../../../../organizationViewer';

export async function GET(req: Request, ctx: RouteContext<'/[space]/open/[slug]'>) {
  const routerFetch = pageLoadOnly(req);
  if (routerFetch) return routerFetch;
  const { space, slug } = await ctx.params;
  const next = safeNext(new URL(req.url).searchParams.get('next')) ?? '/';
  const here = openSpaceHref(slug, next);
  const { profile, space: hub } = await organizationViewer(space, here);
  if (!profile) redirect(signInFor(here));
  const url = await memberHandoffUrl(getRepo(), await requestPlatformOrigin(), hub.id, slug, profile.id, new Date(), next);
  redirect(url ?? frontPageHref);
}
