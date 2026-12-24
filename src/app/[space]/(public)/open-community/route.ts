// Community link on a space (G31): one community, in Discover Kinbaku on the platform host. Sessions
// are per host, so a signed-in person goes over with a one-time 60-second token for the hub (G2
// hand-off the other way). Signed out: the community as a visitor sees it.
import { headers } from 'next/headers';
import { notFound, redirect } from 'next/navigation';
import { platformHost } from '@/config/platform';
import { communityIndexHref } from '@/features/community/paths';
import { hubHandoffUrl } from '@/features/platform/api/handoff';
import { currentViewer } from '@/lib/auth/currentViewer';
import { getServiceRepo } from '@/lib/data/getRepo';
import { headersOrigin, platformOrigin } from '@/lib/tenancy/origin';

export async function GET(_req: Request, ctx: RouteContext<'/[space]/open-community'>) {
  const viewer = await currentViewer((await ctx.params).space);
  if (!viewer) notFound();
  const hub = platformOrigin(headersOrigin(await headers()), platformHost());
  const person = viewer.profile ? { id: viewer.profile.id, displayName: viewer.displayName } : null;
  const url = person && (await hubHandoffUrl(getServiceRepo(), hub, person, new Date(), communityIndexHref));
  redirect(url ?? hub + communityIndexHref);
}
