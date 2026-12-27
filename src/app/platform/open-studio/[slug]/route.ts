// Open Studio (G2 hand-off): the platform session decides who; a one-time 60-second token signs
// only that person in on the space, then Studio opens. Signed out: platform sign-in first.
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { studioHandoffUrl } from '@/features/platform/api/handoff';
import { currentPlatformUser } from '@/lib/auth/currentViewer';
import { getRepo } from '@/lib/data/getRepo';
import { pageLoadOnly } from '@/lib/pageLoadOnly';
import { platformOpenStudioHref, platformSpaceHref } from '@/lib/platformPaths';
import { signInFor } from '@/lib/routes';
import { headersOrigin } from '@/lib/tenancy/origin';

export async function GET(req: Request, ctx: RouteContext<'/platform/open-studio/[slug]'>) {
  const routerFetch = pageLoadOnly(req);
  if (routerFetch) return routerFetch;
  const { slug } = await ctx.params;
  const user = await currentPlatformUser();
  if (!user) redirect(signInFor(platformOpenStudioHref(slug)));
  const url = await studioHandoffUrl(getRepo(), headersOrigin(await headers()), slug, user.profile.id, new Date());
  redirect(url ?? platformSpaceHref(slug));
}
