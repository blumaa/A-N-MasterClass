// Studio side of challenges and meetups: list them per community with entry/RSVP counts and
// create, edit or delete them. Same gate as the rest of Studio: community.edit + a community
// the viewer reaches as staff. Meetups also open to staff of the space that owns their group: club
// meetings (G32) are hub meetups in the club's group. Occurrences of a repeating meetup: ./meetupSessions.
import { viewerCan, type Viewer } from '@/lib/auth/viewer';
import type { CommandResult } from '@/lib/data/commandResult';
import { ConstraintError } from '@/lib/data/errors';
import type { ChallengePatch, MeetupPatch, NewChallenge, NewMeetup, Repo } from '@/lib/data/repo';
import type { AccessGroup, Challenge, Channel, Meetup } from '@/lib/data/types';
import { meetupSessions, runOccurrenceCommand, type OccurrenceCommand, type StudioSession } from './meetupSessions';
import { editable, editsGroup, inGroups, isOwnSpaceGroup } from './studio';

type MeetupRow = Meetup & { rsvpCount: number };

export type StudioEvents = {
  groups: AccessGroup[];
  channels: Channel[];
  challenges: (Challenge & { entryCount: number })[];
  meetups: MeetupRow[];
};

const withRsvps = (repo: Repo, meetups: readonly Meetup[]): Promise<MeetupRow[]> =>
  Promise.all(meetups.map(async (m) => ({ ...m, rsvpCount: (await repo.meetupRsvps(m.id)).length })));

export async function studioEvents(repo: Repo, viewer: Viewer, communityId: string): Promise<StudioEvents | null> {
  if (!viewerCan(viewer, 'community.edit')) return null;
  const community = await editable(repo, viewer, communityId);
  if (!community) return null;
  const [allGroups, allChannels, allChallenges, allMeetups] = await Promise.all([
    repo.accessGroups(community.id),
    repo.channels(community.id),
    repo.challenges(community.id),
    repo.meetups(community.id),
  ]);
  const groups = allGroups.filter((g) => editsGroup(viewer, g));
  const challenges = inGroups(allChallenges, groups);
  const [entries, meetupRows] = await Promise.all([
    Promise.all(challenges.map((c) => repo.challengeEntries(c.id))),
    withRsvps(repo, inGroups(allMeetups, groups)),
  ]);
  return {
    groups,
    channels: inGroups(allChannels, groups),
    challenges: challenges.map((c, i) => ({ ...c, entryCount: entries[i].length })),
    meetups: meetupRows,
  };
}

export type StudioMeetup = { meetup: Meetup; past: StudioSession[]; upcoming: StudioSession[] };

/** One meetup with its occurrences, for the Studio sessions page. */
export async function studioMeetup(repo: Repo, viewer: Viewer, meetupId: string, now: Date): Promise<StudioMeetup | null> {
  if (!viewerCan(viewer, 'community.edit')) return null;
  const meetup = await repo.meetup(meetupId);
  if (!meetup || !(await mayEdit(repo, viewer, meetupTarget(meetup)))) return null;
  return { meetup, ...(await meetupSessions(repo, meetup, now)) };
}

export type EventsCommand =
  | ({ op: 'createChallenge' } & Omit<NewChallenge, 'createdAt'>)
  | { op: 'updateChallenge'; challengeId: string; patch: ChallengePatch }
  | { op: 'deleteChallenge'; challengeId: string }
  | ({ op: 'createMeetup' } & Omit<NewMeetup, 'createdAt'>)
  | { op: 'updateMeetup'; meetupId: string; patch: MeetupPatch }
  | { op: 'deleteMeetup'; meetupId: string }
  | OccurrenceCommand;

const FORBIDDEN: CommandResult = { ok: false, error: 'forbidden' };
const NOT_FOUND: CommandResult = { ok: false, error: 'not_found' };

/** Where a row lives. bySpace: the space that owns the group may edit it too (meetups, not challenges). */
type Target = { communityId: string; groupId: string; bySpace: boolean };
type Placed = Pick<Meetup, 'communityId' | 'accessGroupId'>;
const target = (row: Placed, bySpace: boolean): Target => ({ communityId: row.communityId, groupId: row.accessGroupId, bySpace });
const meetupTarget = (m: Placed): Target => target(m, true);
const challengeTarget = (c: Placed): Target => target(c, false);

/** SQL: can_edit_shared_group or can_edit_space_group (policies meetups_write, challenges_write). */
async function mayEdit(repo: Repo, viewer: Viewer, { communityId, groupId, bySpace }: Target): Promise<boolean> {
  if (await editable(repo, viewer, communityId)) {
    const group = await repo.accessGroup(groupId);
    return group === null || editsGroup(viewer, group);
  }
  return bySpace && isOwnSpaceGroup(repo, viewer, groupId);
}

/** Null = target row missing. */
async function targetOf(repo: Repo, c: EventsCommand): Promise<Target | null> {
  switch (c.op) {
    case 'createChallenge':
      return challengeTarget(c);
    case 'createMeetup':
      return meetupTarget(c);
    case 'updateChallenge':
    case 'deleteChallenge': {
      const challenge = await repo.challenge(c.challengeId);
      return challenge && challengeTarget(challenge);
    }
    case 'updateMeetup':
    case 'deleteMeetup':
    case 'editOccurrence':
    case 'cancelOccurrence': {
      const meetup = await repo.meetup(c.meetupId);
      return meetup && meetupTarget(meetup);
    }
  }
}

async function run(repo: Repo, c: EventsCommand, now: Date): Promise<string | undefined> {
  switch (c.op) {
    case 'createChallenge': {
      const { op: _op, ...input } = c;
      return (await repo.createChallenge({ ...input, createdAt: now })).id;
    }
    case 'updateChallenge':
      return void (await repo.updateChallenge(c.challengeId, c.patch));
    case 'deleteChallenge':
      return void (await repo.deleteChallenge(c.challengeId));
    case 'createMeetup': {
      const { op: _op, ...input } = c;
      return (await repo.createMeetup({ ...input, createdAt: now })).id;
    }
    case 'updateMeetup':
      return void (await repo.updateMeetup(c.meetupId, c.patch));
    case 'deleteMeetup':
      return void (await repo.deleteMeetup(c.meetupId));
    case 'editOccurrence':
    case 'cancelOccurrence':
      return runOccurrenceCommand(repo, c);
  }
}

export async function editEvents(repo: Repo, viewer: Viewer, c: EventsCommand, now: Date): Promise<CommandResult> {
  if (!viewer.profile || !viewerCan(viewer, 'community.edit')) return FORBIDDEN;
  const place = await targetOf(repo, c);
  if (!place || !(await mayEdit(repo, viewer, place))) return NOT_FOUND;
  try {
    return { ok: true, id: await run(repo, c, now) };
  } catch (e) {
    if (e instanceof ConstraintError) return { ok: false, error: 'invalid', message: e.message };
    throw e;
  }
}
