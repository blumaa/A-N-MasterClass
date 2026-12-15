// Staff export of a challenge's entries; 404 for anyone who cannot see them.
import { challengeCsv, challengePage } from '@/features/community/api/challenges';
import { getRepo } from '@/lib/data/getRepo';
import { sectionShell } from '@/app/[space]/sectionShell';

export async function GET(_req: Request, ctx: RouteContext<'/[space]/events/challenges/[challenge]/entries.csv'>) {
  const { space, challenge } = await ctx.params;
  const data = await sectionShell(space);
  const page = data && (await challengePage(getRepo(), data.viewer, data.shell.community, data.shell.access, challenge, new Date()));
  if (!page?.entries) return new Response(null, { status: 404 });
  return new Response(challengeCsv(page.entries), {
    headers: {
      'content-type': 'text/csv; charset=utf-8',
      'content-disposition': `attachment; filename="challenge-${page.challenge.id}-entries.csv"`,
      'cache-control': 'no-store',
    },
  });
}
