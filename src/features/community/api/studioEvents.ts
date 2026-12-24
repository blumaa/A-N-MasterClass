// Studio side of challenges and meetups: list them per community with entry/RSVP counts and
// create, edit or delete them. Same gate as the rest of Studio: products.edit + a community
// the viewer reaches as staff. Meetups also open to staff of the space that owns their group: club
// meetings (G32) are hub meetups in the club's group. Occurrences of a repeating meetup: ./meetupSessions.
import { viewerCan, type Viewer } from '@/lib/auth/viewer';
import type { CommandResult } from '@/lib/data/commandResult';
import { ConstraintError } from '@/lib/data/errors';
import type { ChallengePatch, MeetupPatch, NewChallenge, NewMeetup, Repo } from '@/lib/data/repo';
import type { AccessGroup, Challenge, Channel, Meetup } from '@/lib/data/types';
import { meetupSessions, runOccurrenceCommand, type OccurrenceCommand, type StudioSession } from './meetupSessions';
import { editable, hubCommunity, isOwnSpaceGroup } from './studio';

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
  if (!viewerCan(viewer, 'products.edit')) return null;
  const community = await editable(repo, viewer, communityId);
  if (!community) return null;
  const [groups, channels, challenges, meetups] = await Promise.all([
    repo.accessGroups(community.id),
    repo.channels(community.id),
    repo.challenges(community.id),
    repo.meetups(community.id),
  ]);
  const [entries, meetupRows] = await Promise.all([
    Promise.all(challenges.map((c) => repo.challengeEntries(c.id))),
    withRsvps(repo, meetups),
  ]);
  return {
    groups,
    channels,
    challenges: challenges.map((c, i) => ({ ...c, entryCount: entries[i].length })),
    meetups: meetupRows,
  };
}

export type StudioClubEvents = { communityId: string; groupId: string; channels: Channel[]; meetups: MeetupRow[] };

/** Discover side of one club of the viewer's space: its channel and meetings. */
export async function studioClubEvents(repo: Repo, viewer: Viewer, clubId: string): Promise<StudioClubEvents | null> {
  if (!viewerCan(viewer, 'products.edit')) return null;
  const hub = await hubCommunity(repo);
  const group = hub && (await repo.accessGroups(hub.id)).find((g) => g.clubId === clubId && g.spaceId === viewer.space.id);
  if (!hub || !group) return null;
  const [channels, meetups] = await Promise.all([repo.channels(hub.id), repo.meetups(hub.id)]);
  return {
    communityId: hub.id,
    groupId: group.id,
    channels: channels.filter((c) => c.accessGroupId === group.id),
    meetups: await withRsvps(repo, meetups.filter((m) => m.accessGroupId === group.id)),
  };
}

export type StudioMeetup = { meetup: Meetup; past: StudioSession[]; upcoming: StudioSession[] };

/** One meetup with its occurrences, for the Studio sessions page. */
export async function studioMeetup(repo: Repo, viewer: Viewer, meetupId: string, now: Date): Promise<StudioMeetup | null> {
  if (!viewerCan(viewer, 'products.edit')) return null;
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

/** Owner of a row: its community, and for meetups the group whose space may edit too. */
type Target = { communityId: string; groupId?: string };
const meetupTarget = (m: Pick<Meetup, 'communityId' | 'accessGroupId'>): Target => ({ communityId: m.communityId, groupId: m.accessGroupId });

/** SQL: can_edit_community or can_edit_space_group (policy meetups_write). */
async function mayEdit(repo: Repo, viewer: Viewer, { communityId, groupId }: Target): Promise<boolean> {
  if (await editable(repo, viewer, communityId)) return true;
  return groupId !== undefined && isOwnSpaceGroup(repo, viewer, groupId);
}

/** Null = target row missing. */
async function targetOf(repo: Repo, c: EventsCommand): Promise<Target | null> {
  switch (c.op) {
    case 'createChallenge':
      return { communityId: c.communityId };
    case 'createMeetup':
      return meetupTarget(c);
    case 'updateChallenge':
    case 'deleteChallenge': {
      const challenge = await repo.challenge(c.challengeId);
      return challenge && { communityId: challenge.communityId };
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
  if (!viewer.profile || !viewerCan(viewer, 'products.edit')) return FORBIDDEN;
  const target = await targetOf(repo, c);
  if (!target || !(await mayEdit(repo, viewer, target))) return NOT_FOUND;
  try {
    return { ok: true, id: await run(repo, c, now) };
  } catch (e) {
    if (e instanceof ConstraintError) return { ok: false, error: 'invalid', message: e.message };
    throw e;
  }
}
