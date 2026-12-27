// Community link on a space (G31): one community, in Discover Kinbaku on the platform host. Sessions
// are per host, so a signed-in person goes over with a one-time 60-second token for the hub (G2
// hand-off the other way). `?next=` = a path there (club channel). Signed out: the community as a visitor sees it.
import { headers } from 'next/headers';
import { notFound, redirect } from 'next/navigation';
import { platformHost } from '@/config/platform';
import { communityIndexHref } from '@/features/community/paths';
import { hubHandoffUrl } from '@/features/platform/api/handoff';
import { currentViewer } from '@/lib/auth/currentViewer';
import { getServiceRepo } from '@/lib/data/getRepo';
import { pageLoadOnly } from '@/lib/pageLoadOnly';
import { safeNext } from '@/lib/routes';
import { headersOrigin, platformOrigin } from '@/lib/tenancy/origin';

export async function GET(req: Request, ctx: RouteContext<'/[space]/open-community'>) {
  const routerFetch = pageLoadOnly(req);
  if (routerFetch) return routerFetch;
  const viewer = await currentViewer((await ctx.params).space);
  if (!viewer) notFound();
  const hub = platformOrigin(headersOrigin(await headers()), platformHost());
  const next = safeNext(new URL(req.url).searchParams.get('next')) ?? communityIndexHref;
  const person = viewer.profile ? { id: viewer.profile.id, displayName: viewer.displayName } : null;
  const url = person && (await hubHandoffUrl(getServiceRepo(), hub, viewer.space.organizationId, person, new Date(), next));
  redirect(url ?? hub + next);
}
