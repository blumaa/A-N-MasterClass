// Community link on a space (G31): one community, on its organization's address. Sessions
// are per host, so a signed-in person goes over with a one-time 60-second token for the hub (G2
// hand-off the other way). `?next=` = a path there (club channel). Signed out: the community as a visitor sees it.
import { notFound, redirect } from 'next/navigation';
import { isHubSpace } from '@/config/platform';
import { communityIndexHref } from '@/features/community/paths';
import { hubHandoffUrl } from '@/features/platform/api/handoff';
import { currentViewer } from '@/lib/auth/currentViewer';
import { siteLanding } from '@/lib/auth/siteViewers';
import { getServiceRepo } from '@/lib/data/getRepo';
import { pageLoadOnly } from '@/lib/pageLoadOnly';
import { safeNext } from '@/lib/routes';
import { organizationSite } from '@/lib/tenancy/organizationSite';
import { requestPlatformOrigin } from '@/lib/tenancy/requestPlatformOrigin';
import { sharedAddress } from '@/lib/tenancy/sharedAddress';

export async function GET(req: Request, ctx: RouteContext<'/[space]/open-community'>) {
  const routerFetch = pageLoadOnly(req);
  if (routerFetch) return routerFetch;
  const viewer = await currentViewer((await ctx.params).space);
  if (!viewer) notFound();
  const next = safeNext(new URL(req.url).searchParams.get('next')) ?? communityIndexHref;
  if (isHubSpace(viewer.space)) redirect(next);
  const service = getServiceRepo();
  // Same address, same session (G55): no token needed.
  if (await sharedAddress()) redirect(viewer.profile ? await siteLanding(service, viewer, viewer.profile.id, next) : next);
  const hub = await organizationSite(service, await requestPlatformOrigin(), viewer.space.organizationId);
  if (!hub) notFound();
  const url = viewer.profile && (await hubHandoffUrl(service, hub.origin, viewer.space.organizationId, viewer.profile.id, new Date(), next));
  redirect(url ?? hub.origin + next);
}
