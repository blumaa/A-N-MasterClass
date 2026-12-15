// "Add to calendar" file for one meetup. The event points at the meetup page on this host,
// never at the join link (that stays gated until shortly before the start).
import { meetupIcs } from '@/features/community/api/meetups';
import { meetupHref } from '@/features/community/paths';
import { getRepo } from '@/lib/data/getRepo';
import { sectionShell } from '@/app/[space]/sectionShell';

export async function GET(req: Request, ctx: RouteContext<'/[space]/events/meetups/[meetup]/event.ics'>) {
  const { space, meetup } = await ctx.params;
  const data = await sectionShell(space);
  const pageUrl = new URL(meetupHref(meetup), req.url).href;
  const ics = data && (await meetupIcs(getRepo(), data.shell.community, data.shell.access, meetup, pageUrl, new Date()));
  if (!ics) return new Response(null, { status: 404 });
  return new Response(ics, {
    headers: {
      'content-type': 'text/calendar; charset=utf-8',
      'content-disposition': `attachment; filename="meetup-${meetup}.ics"`,
      'cache-control': 'no-store',
    },
  });
}
