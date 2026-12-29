// Clubs part of the fake repo (G32, G44). Same rules as supabase/migrations/*_clubs.sql.
import { occurrenceOf } from '@/lib/calendar/recurrence';
import { CLUB_IN_USE, CLUB_NEEDS_HUB, CLUB_NOT_OPEN, CLUB_PAID, ConstraintError } from '../errors';
import { grantIsActive } from '../grants';
import type { Repo } from '../repo';
import { ALL_GROUP_FEATURES, type AccessGroup, type ClubEmail, type ClubMember, type Grant, type Product } from '../types';
import type { Db } from './db';

type ClubRepo = Pick<
  Repo,
  | 'clubMembers'
  | 'clubsJoined'
  | 'joinClub'
  | 'leaveClub'
  | 'dropEndedClubMembers'
  | 'deleteClub'
  | 'setClubEmails'
  | 'clubEmails'
  | 'addClubEmail'
  | 'finishClubEmail'
  | 'claimClubReminders'
>;
type HubContent = Pick<Repo, 'createChannel' | 'deleteChannel' | 'deleteMeetup' | 'deleteChallenge'>;

const byJoined = (a: ClubMember, b: ClubMember): number => a.joinedAt.getTime() - b.joinedAt.getTime();

/** Community of the organization the space is in. SQL organization_community. */
function hubCommunity(db: Db, spaceId: string): Product {
  const organizationId = db.spaces.find((s) => s.id === spaceId)?.organizationId;
  const hub = db.products.find((p) => p.kind === 'community' && p.spaceId === organizationId);
  if (!hub) throw new ConstraintError(CLUB_NEEDS_HUB);
  return hub;
}

/** One group in each community the club's space has been in. */
const clubGroups = (db: Db, clubId: string): ReadonlySet<string | null> =>
  new Set(db.accessGroups.filter((g) => g.clubId === clubId).map((g) => g.id));

/** SQL: triggers products_club_group and products_club_rename. */
export function clubTriggers(db: Db, id: (prefix: string) => string, hub: HubContent) {
  return {
    async created(club: Product): Promise<void> {
      const communityId = hubCommunity(db, club.spaceId).id;
      if (db.accessGroups.some((g) => g.communityId === communityId && g.clubId === club.id)) return;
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
      const groups = clubGroups(db, clubId);
      for (const g of db.accessGroups) if (groups.has(g.id)) g.title = to;
      for (const c of db.channels) if (groups.has(c.accessGroupId) && c.title === from) c.title = to;
    },
  };
}

const isRow = (clubId: string, profileId: string) => (m: ClubMember) => m.clubId === clubId && m.profileId === profileId;

const holds = (db: Db, productId: string, profileId: string): boolean =>
  db.grants.some((g) => g.productId === productId && g.profileId === profileId && grantIsActive(g, new Date()));

/** SQL: view active_club_members. */
const counts = (db: Db) => (m: ClubMember): boolean => !m.byGrant || holds(db, m.clubId, m.profileId);

const newMember = (clubId: string, profileId: string, byGrant: boolean): ClubMember => ({
  clubId,
  profileId,
  joinedAt: new Date(),
  emailReminders: true,
  emailMessages: true,
  byGrant,
});

/** SQL: trigger grants_join_club. wasActive: before this change; a renewal in time changes nothing. */
export function grantJoinsClub(db: Db, grant: Grant, wasActive: boolean): void {
  const { productId, profileId } = grant;
  if (wasActive || !grantIsActive(grant, new Date()) || db.products.find((p) => p.id === productId)?.kind !== 'club') return;
  if (!db.clubMembers.some(isRow(productId, profileId))) db.clubMembers.push(newMember(productId, profileId, true));
}

export function createFakeClubRepo(db: Db, id: (prefix: string) => string, hub: HubContent): ClubRepo {
  /** SQL: club_is_sold. */
  const isSold = (clubId: string) =>
    db.offerProducts.some((op) => op.productId === clubId && db.offers.some((o) => o.id === op.offerId && o.status === 'published'));
  /** SQL: trigger club_members_left. RSVPs to dates not over yet go; past ones stay as history. */
  const dropRsvps = (clubId: string, profileId: string, now: Date) => {
    const groups = clubGroups(db, clubId);
    const meetups = new Map(db.meetups.filter((m) => groups.has(m.accessGroupId)).map((m) => [m.id, m]));
    db.meetupRsvps = db.meetupRsvps.filter((r) => {
      const m = r.profileId === profileId ? meetups.get(r.meetupId) : undefined;
      const edit = db.meetupOccurrences.find((e) => e.meetupId === r.meetupId && e.occurrence === r.occurrence);
      const o = m && occurrenceOf(m, r.occurrence, edit);
      return !o || o.endsAt < now;
    });
  };
  const drop = (clubId: string, profileId: string) => {
    const mine = isRow(clubId, profileId);
    db.clubMembers = db.clubMembers.filter((m) => !mine(m));
    db.clubRemindersSent = db.clubRemindersSent.filter((r) => !(r.clubId === clubId && r.profileId === profileId));
    dropRsvps(clubId, profileId, new Date());
  };
  return {
    clubMembers: async (clubId) => db.clubMembers.filter((m) => m.clubId === clubId && counts(db)(m)).toSorted(byJoined),
    clubsJoined: async (profileId) => db.clubMembers.filter((m) => m.profileId === profileId && counts(db)(m)).toSorted(byJoined),
    async joinClub(clubId, profileId) {
      const club = db.products.find((p) => p.id === clubId);
      if (club?.kind !== 'club' || club.status !== 'published') throw new ConstraintError(CLUB_NOT_OPEN);
      const sold = isSold(clubId);
      if (sold && !holds(db, clubId, profileId)) throw new ConstraintError(CLUB_PAID);
      const row = db.clubMembers.find(isRow(clubId, profileId));
      if (row && counts(db)(row)) return;
      if (row) drop(clubId, profileId);
      db.clubMembers.push(newMember(clubId, profileId, sold));
    },
    async leaveClub(clubId, profileId) {
      drop(clubId, profileId);
    },
    async dropEndedClubMembers() {
      const ended = db.clubMembers.filter((m) => !counts(db)(m));
      for (const m of ended) drop(m.clubId, m.profileId);
      return ended.length;
    },
    async deleteClub(clubId) {
      if (db.products.find((p) => p.id === clubId)?.kind !== 'club') return;
      const held = db.grants.some((g) => g.productId === clubId && grantIsActive(g, new Date()));
      if (held || db.offerProducts.some((op) => op.productId === clubId)) throw new ConstraintError(CLUB_IN_USE);
      const groups = clubGroups(db, clubId);
      const inGroup = (row: { accessGroupId: string | null }) => groups.has(row.accessGroupId);
      for (const m of db.meetups.filter(inGroup)) await hub.deleteMeetup(m.id);
      for (const c of db.challenges.filter(inGroup)) await hub.deleteChallenge(c.id);
      for (const c of db.channels.filter(inGroup)) await hub.deleteChannel(c.id);
      db.accessGroups = db.accessGroups.filter((g) => g.clubId !== clubId);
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
