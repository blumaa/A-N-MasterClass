// Club meetings on the club's own space (G32): hub meetups of the club's Discover group, seen by who
// holds that group (joined members, staff of the space). The viewer stands on the space, the rules are
// the hub community's, narrowed to this one group.
import { viewerInSpace, type Viewer } from '@/lib/auth/viewer';
import { localDate, monthGrid, monthParam, monthWindow, type CalendarMonth } from '@/lib/calendar/month';
import type { Repo } from '@/lib/data/repo';
import type { Product } from '@/lib/data/types';
import { channelHref } from '../paths';
import { accessInGroup, communityAccess, type CommunityAccess } from './access';
import { meetupsBetween, meetupSeries, nearMeetups, type MeetupItem, type MeetupList } from './meetups';
import { hubCommunity } from './studio';

export type ClubScope = { viewer: Viewer; community: Product; access: CommunityAccess; groupId: string };

/** Null when the viewer does not hold the club's group. */
export async function clubScope(repo: Repo, viewer: Viewer, clubId: string, now: Date): Promise<ClubScope | null> {
  if (!viewer.profile) return null;
  const community = await hubCommunity(repo);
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
