// Hand-off landing (G2): the platform redirects here with a one-time, 60-second token for this
// space. Valid: sign its owner in here, open `next`. Used, expired or another space's: sign-in page.
import { notFound, redirect } from 'next/navigation';
import { claimAccount } from '@/lib/auth/claimAccount';
import { currentViewer } from '@/lib/auth/currentViewer';
import { startSession } from '@/lib/auth/session';
import { getServiceRepo } from '@/lib/data/getRepo';
import { safeNext, signInFor, studioHref } from '@/lib/routes';

export async function GET(req: Request, ctx: RouteContext<'/[space]/handoff'>) {
  const viewer = await currentViewer((await ctx.params).space);
  if (!viewer) notFound();
  const query = new URL(req.url).searchParams;
  const next = safeNext(query.get('next')) ?? studioHref;
  const profileId = await claimAccount(getServiceRepo(), viewer.space.id, query.get('token') ?? '', new Date());
  if (!profileId) redirect(signInFor(next));
  await startSession(profileId);
  redirect(next);
}
