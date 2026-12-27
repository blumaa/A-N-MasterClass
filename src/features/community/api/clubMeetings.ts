// Club meetings on the club's own space (G32): hub meetups of the club's Discover group, seen by who
// holds that group (joined members, staff of the space). The viewer stands on the space, the rules are
// the hub community's, narrowed to this one group.
import { isHubSpace } from '@/config/platform';
import { viewerInSpace, type Viewer } from '@/lib/auth/viewer';
import { occurrenceKey } from '@/lib/calendar/recurrence';
import { localDate, monthGrid, monthParam, monthWindow, type CalendarMonth } from '@/lib/calendar/month';
import type { Repo } from '@/lib/data/repo';
import type { Product } from '@/lib/data/types';
import { channelHref } from '../paths';
import { accessInGroup, accessInGroups, communityAccess, type CommunityAccess } from './access';
import { meetupsBetween, meetupSeries, shownBetween, nearMeetups, type MeetupItem, type MeetupList, type MeetupSeries } from './meetups';
import { hubCommunity } from './studio';

export type ClubScope = { viewer: Viewer; community: Product; access: CommunityAccess; groupId: string };

/** Null when the viewer does not hold the club's group. */
export async function clubScope(repo: Repo, viewer: Viewer, clubId: string, now: Date): Promise<ClubScope | null> {
  if (!viewer.profile) return null;
  const community = await hubCommunity(repo, viewer.space.organizationId);
  if (!community) return null;
  const [there, groups] = await Promise.all([viewerInSpace(repo, viewer, community.spaceId), repo.accessGroups(community.id)]);
  const group = groups.find((g) => g.clubId === clubId);
  if (!there || !group) return null;
  const access = accessInGroup(await communityAccess(repo, there, community, now), group.id);
  return access && { viewer: there, community, access, groupId: group.id };
}

/** Path of the club's channel on the platform host; null when staff deleted it. */
export async function clubChannelPath(repo: Repo, { community, groupId }: ClubScope): Promise<string | null> {
  const channel = (await repo.channels(community.id)).find((c) => c.accessGroupId === groupId);
  return channel ? channelHref(community.slug, channel.id) : null;
}

export type ClubDates = { list: MeetupList; month: CalendarMonth; items: MeetupItem[]; timeZone: string; today: string };

/** Meetings around now plus one calendar month, in the viewer's zone (unknown yet: the meetings' own). */
export async function clubDates(
  repo: Repo,
  { viewer, community, access }: ClubScope,
  { month, viewerZone, now }: { month: string | string[] | undefined; viewerZone: string | null; now: Date },
): Promise<ClubDates | null> {
  const found = await meetupSeries(repo, viewer, community, access, now);
  if (!found) return null;
  const timeZone = viewerZone ?? found.series[0]?.m.timeZone ?? 'UTC';
  const key = monthParam(month, now, timeZone);
  const { from, to } = monthWindow(key, timeZone);
  return { list: nearMeetups(found), month: monthGrid(key), items: meetupsBetween(found, from, to), timeZone, today: localDate(now, timeZone) };
}

export type ClubsMeetings = { series: MeetupSeries; /** access group id -> club id */ clubOf: ReadonlyMap<string, string> };

/** Meetings of several clubs of one organization at once (Home, G35). Null when none is in reach. */
export async function clubsMeetings(repo: Repo, viewer: Viewer, clubIds: readonly string[], now: Date): Promise<ClubsMeetings | null> {
  if (!viewer.profile || clubIds.length === 0) return null;
  const community = await hubCommunity(repo, viewer.space.organizationId);
  if (!community) return null;
  const [there, groups] = await Promise.all([viewerInSpace(repo, viewer, community.spaceId), repo.accessGroups(community.id)]);
  if (!there) return null;
  const clubOf = new Map(groups.flatMap((g) => (g.clubId && clubIds.includes(g.clubId) ? [[g.id, g.clubId] as const] : [])));
  const access = accessInGroups(await communityAccess(repo, there, community, now), [...clubOf.keys()]);
  const series = access && (await meetupSeries(repo, there, community, access, now));
  return series && { series, clubOf };
}

export type ClubMeetingDate = { clubId: string; meetupId: string; occurrence: number; key: string; title: string; startsAt: Date; timeZone: string };

/** Meeting dates of every club of every organization starting in [from, to), soonest first. No viewer: service repo, for reminders. */
export async function clubMeetingDates(service: Repo, from: Date, to: Date): Promise<ClubMeetingDate[]> {
  const hubs = (await service.spaces()).filter(isHubSpace);
  const dates = await Promise.all(hubs.map((hub) => organizationDates(service, hub.id, from, to)));
  return dates.flat().toSorted((a, b) => a.startsAt.getTime() - b.startsAt.getTime());
}

async function organizationDates(service: Repo, organizationId: string, from: Date, to: Date): Promise<ClubMeetingDate[]> {
  const community = await hubCommunity(service, organizationId);
  if (!community) return [];
  const [meetups, groups] = await Promise.all([service.meetups(community.id), service.accessGroups(community.id)]);
  const clubOf = new Map(groups.flatMap((g) => (g.clubId ? [[g.id, g.clubId] as const] : [])));
  const dates = await Promise.all(
    meetups.map(async (m) => {
      const clubId = clubOf.get(m.accessGroupId);
      if (!clubId) return [];
      return shownBetween(m, await service.meetupOccurrences(m.id), from, to).map((o) => ({
        clubId,
        meetupId: m.id,
        occurrence: o.n,
        key: occurrenceKey(m.id, o.n),
        title: o.title,
        startsAt: o.startsAt,
        timeZone: m.timeZone,
      }));
    }),
  );
  return dates.flat().toSorted((a, b) => a.startsAt.getTime() - b.startsAt.getTime());
}
