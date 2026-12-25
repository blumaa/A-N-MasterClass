// Clubs part of the fake repo (G32). Same rules as supabase/migrations/*_clubs.sql.
import { isHubSpace } from '@/config/platform';
import { occurrenceOf } from '@/lib/calendar/recurrence';
import { CLUB_NEEDS_HUB, CLUB_NOT_OPEN, ConstraintError } from '../errors';
import type { Repo } from '../repo';
import { ALL_GROUP_FEATURES, type AccessGroup, type ClubEmail, type ClubMember, type Product } from '../types';
import type { Db } from './db';

type ClubRepo = Pick<
  Repo,
  | 'clubMembers'
  | 'clubsJoined'
  | 'joinClub'
  | 'leaveClub'
  | 'deleteClub'
  | 'setClubEmails'
  | 'clubEmails'
  | 'addClubEmail'
  | 'finishClubEmail'
  | 'claimClubReminders'
>;
type HubContent = Pick<Repo, 'createChannel' | 'deleteChannel' | 'deleteMeetup' | 'deleteChallenge'>;

const byJoined = (a: ClubMember, b: ClubMember): number => a.joinedAt.getTime() - b.joinedAt.getTime();

function hubCommunity(db: Db): Product {
  const hub = db.products.find((p) => p.kind === 'community' && db.spaces.some((s) => s.id === p.spaceId && isHubSpace(s)));
  if (!hub) throw new ConstraintError(CLUB_NEEDS_HUB);
  return hub;
}

/** SQL: triggers products_club_group and products_club_rename. */
export function clubTriggers(db: Db, id: (prefix: string) => string, hub: HubContent) {
  return {
    async created(club: Product): Promise<void> {
      const communityId = hubCommunity(db).id;
      const group: AccessGroup = {
        id: id('group'),
        communityId,
        title: club.title,
        isDefault: false,
        spaceId: club.spaceId,
        clubId: club.id,
        ...ALL_GROUP_FEATURES,
      };
      db.accessGroups.push(group);
      await hub.createChannel({ communityId, accessGroupId: group.id, title: club.title, kind: 'feed', privacy: 'public', readOnly: false });
    },
    renamed(clubId: string, from: string, to: string): void {
      const group = db.accessGroups.find((g) => g.clubId === clubId);
      if (!group) return;
      group.title = to;
      for (const c of db.channels) if (c.accessGroupId === group.id && c.title === from) c.title = to;
    },
  };
}

export function createFakeClubRepo(db: Db, id: (prefix: string) => string, hub: HubContent): ClubRepo {
  const isRow = (clubId: string, profileId: string) => (m: ClubMember) => m.clubId === clubId && m.profileId === profileId;
  /** SQL: trigger club_members_left. RSVPs to dates not over yet go; past ones stay as history. */
  const dropRsvps = (clubId: string, profileId: string, now: Date) => {
    const group = db.accessGroups.find((g) => g.clubId === clubId);
    const meetups = new Map(db.meetups.filter((m) => m.accessGroupId === group?.id).map((m) => [m.id, m]));
    db.meetupRsvps = db.meetupRsvps.filter((r) => {
      const m = r.profileId === profileId ? meetups.get(r.meetupId) : undefined;
      const edit = db.meetupOccurrences.find((e) => e.meetupId === r.meetupId && e.occurrence === r.occurrence);
      const o = m && occurrenceOf(m, r.occurrence, edit);
      return !o || o.endsAt < now;
    });
  };
  return {
    clubMembers: async (clubId) => db.clubMembers.filter((m) => m.clubId === clubId).toSorted(byJoined),
    clubsJoined: async (profileId) => db.clubMembers.filter((m) => m.profileId === profileId).toSorted(byJoined),
    async joinClub(clubId, profileId) {
      const club = db.products.find((p) => p.id === clubId);
      if (club?.kind !== 'club' || club.status !== 'published') throw new ConstraintError(CLUB_NOT_OPEN);
      if (!db.clubMembers.some(isRow(clubId, profileId))) db.clubMembers.push({ clubId, profileId, joinedAt: new Date(), emailReminders: true, emailMessages: true });
    },
    async leaveClub(clubId, profileId) {
      const mine = isRow(clubId, profileId);
      db.clubMembers = db.clubMembers.filter((m) => !mine(m));
      db.clubRemindersSent = db.clubRemindersSent.filter((r) => !(r.clubId === clubId && r.profileId === profileId));
      dropRsvps(clubId, profileId, new Date());
    },
    async deleteClub(clubId) {
      if (db.products.find((p) => p.id === clubId)?.kind !== 'club') return;
      const group = db.accessGroups.find((g) => g.clubId === clubId);
      const inGroup = (row: { accessGroupId: string | null }) => row.accessGroupId === group?.id;
      for (const m of db.meetups.filter(inGroup)) await hub.deleteMeetup(m.id);
      for (const c of db.challenges.filter(inGroup)) await hub.deleteChallenge(c.id);
      for (const c of db.channels.filter(inGroup)) await hub.deleteChannel(c.id);
      db.accessGroups = db.accessGroups.filter((g) => g.id !== group?.id);
      db.clubMembers = db.clubMembers.filter((m) => m.clubId !== clubId);
      db.clubEmails = db.clubEmails.filter((e) => e.clubId !== clubId);
      db.clubRemindersSent = db.clubRemindersSent.filter((r) => r.clubId !== clubId);
      db.products = db.products.filter((p) => p.id !== clubId);
    },
    async setClubEmails(clubId, profileId, patch) {
      const row = db.clubMembers.find(isRow(clubId, profileId));
      if (row) Object.assign(row, patch);
    },
    // Rows are added oldest first, so the last one is the newest.
    clubEmails: async (clubId) => db.clubEmails.filter((e) => e.clubId === clubId).toReversed(),
    async addClubEmail(input) {
      const row: ClubEmail = { id: id('club-email'), ...input, createdAt: new Date(), sent: null, failed: null };
      db.clubEmails.push(row);
      return row;
    },
    async finishClubEmail(emailId, counts) {
      const row = db.clubEmails.find((e) => e.id === emailId);
      if (row) Object.assign(row, counts);
    },
    async claimClubReminders(meeting, profileIds) {
      const claimed = (profileId: string) =>
        db.clubRemindersSent.some((r) => r.profileId === profileId && r.meetupId === meeting.meetupId && r.occurrence === meeting.occurrence);
      const fresh = profileIds.filter((p) => !claimed(p));
      db.clubRemindersSent.push(...fresh.map((profileId) => ({ ...meeting, profileId, sentAt: new Date() })));
      return fresh;
    },
  };
}
