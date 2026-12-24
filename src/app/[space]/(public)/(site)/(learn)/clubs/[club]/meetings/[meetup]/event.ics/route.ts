// "Add to calendar" file for one club meeting. Points at the meeting page, never at the video link.
import { clubMeetingHref } from '@/features/clubs/paths';
import { meetupIcs } from '@/features/community/api/meetups';
import { getRepo } from '@/lib/data/getRepo';
import { icsResponse } from '@/lib/calendar/icsResponse';
import { loadClub } from '../../../loadClub';

export async function GET(req: Request, ctx: RouteContext<'/[space]/clubs/[club]/meetings/[meetup]/event.ics'>) {
  const { space, club, meetup } = await ctx.params;
  const scope = (await loadClub(space, club))?.scope;
  const pageUrl = new URL(clubMeetingHref(club, meetup), req.url).href;
  return icsResponse(scope ? await meetupIcs(getRepo(), scope.community, scope.access, meetup, pageUrl, new Date()) : null, `meeting-${meetup}`);
}
