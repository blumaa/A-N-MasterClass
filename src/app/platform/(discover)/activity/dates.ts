// Dates of My activity (G33): meetings of joined clubs + sessions of held coaching, soonest first.
// Composed here because clubs' meetings live in community and sessions in coaching.
import { clubMeetingHref } from '@/features/clubs/paths';
import { clubsMeetings } from '@/features/community/api/clubMeetings';
import { meetupsBetween, nearMeetups } from '@/features/community/api/meetups';
import { heldSessions } from '@/features/coaching/api/booking';
import { sessionHref } from '@/features/coaching/paths';
import type { MyThings } from '@/features/platform/api/activity';
import type { ActivityDate } from '@/features/platform/components/Activity';
import type { Viewer } from '@/lib/auth/viewer';
import type { Repo } from '@/lib/data/repo';
import { platformOpenHref } from '@/lib/platformPaths';

/** `range` null: everything not over yet (repeating meetings: the next ones of each). */
export async function activityDates(
  repo: Repo,
  viewer: Viewer,
  { products }: MyThings,
  range: { from: Date; to: Date } | null,
  now: Date,
): Promise<ActivityDate[]> {
  if (!viewer.profile) return [];
  const [meetings, sessions] = await Promise.all([
    clubsMeetings(repo, viewer, products.club.map((c) => c.product.id), now),
    heldSessions(repo, viewer.profile.id, products.coaching.map((c) => c.product)),
  ]);
  const spaceOf = new Map([...products.club, ...products.coaching].map((p) => [p.product.id, p]));

  const shown = !meetings ? [] : range ? meetupsBetween(meetings.series, range.from, range.to) : nearMeetups(meetings.series).upcoming;
  const clubDates = shown.flatMap((m): ActivityDate[] => {
    const club = spaceOf.get(meetings?.clubOf.get(m.accessGroupId) ?? '');
    if (!club) return [];
    const { key, title, startsAt, endsAt, timeZone, going } = m;
    const href = platformOpenHref(club.space.slug, clubMeetingHref(club.product.slug, key));
    return [{ key, kind: 'club', title, of: club.product.title, space: club.space.name, startsAt, endsAt, timeZone, going, href }];
  });

  const inRange = (s: { startsAt: Date; endsAt: Date }) => (range ? s.startsAt >= range.from && s.startsAt < range.to : s.endsAt > now);
  const sessionDates = sessions.flatMap(({ session, product, timeZone }): ActivityDate[] => {
    const held = spaceOf.get(product.id);
    if (!held || !inRange(session)) return [];
    const { id: key, title, startsAt, endsAt } = session;
    const href = platformOpenHref(held.space.slug, sessionHref(product.slug, key));
    return [{ key, kind: 'coaching', title, of: product.title, space: held.space.name, startsAt, endsAt, timeZone, going: null, href }];
  });

  return [...clubDates, ...sessionDates].toSorted((a, b) => a.startsAt.getTime() - b.startsAt.getTime());
}
