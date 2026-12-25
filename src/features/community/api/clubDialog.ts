// What the Studio club calendar opens on top of itself, from the URL: a new meeting on a day, one
// date of a series, or a whole meeting (a one-off, or a series). Same scope as the calendar, so
// another club's meetings never open here.
import type { Repo } from '@/lib/data/repo';
import type { Meetup } from '@/lib/data/types';
import { zonedToUtc } from '@/lib/format/zoned';
import type { ClubScope } from './clubMeetings';
import { meetupItem, type MeetupItem } from './meetups';

type Param = string | string[] | undefined;
export type DialogParams = { add?: Param; edit?: Param; series?: Param };
export type ClubDialog =
  | { kind: 'add'; date: string; location: string }
  | { kind: 'date'; meeting: MeetupItem }
  | { kind: 'meeting'; meetup: Meetup; ended: boolean };

const isDay = (v: Param): v is string => typeof v === 'string' && zonedToUtc(`${v}T00:00`, 'UTC') !== null;

/** Clubs mostly keep one video room: offer the newest meeting's link. */
async function lastLocation(repo: Repo, { community, groupId }: ClubScope): Promise<string> {
  const own = (await repo.meetups(community.id)).filter((m) => m.accessGroupId === groupId);
  return own.toSorted((a, b) => b.createdAt.getTime() - a.createdAt.getTime())[0]?.location ?? '';
}

export async function clubDialog(repo: Repo, scope: ClubScope, { add, edit, series }: DialogParams, now: Date): Promise<ClubDialog | null> {
  if (isDay(add)) return { kind: 'add', date: add, location: await lastLocation(repo, scope) };
  if (typeof edit === 'string') {
    const meeting = await meetupItem(repo, scope.viewer, scope.community, scope.access, edit, now);
    if (!meeting) return null;
    return meeting.repeat ? { kind: 'date', meeting } : whole(repo, scope, meeting.id, now);
  }
  return typeof series === 'string' ? whole(repo, scope, series, now) : null;
}

async function whole(repo: Repo, { community, groupId }: ClubScope, id: string, now: Date): Promise<ClubDialog | null> {
  const meetup = (await repo.meetups(community.id)).find((m) => m.id === id && m.accessGroupId === groupId);
  return meetup ? { kind: 'meeting', meetup, ended: meetup.endsAt < now } : null;
}
