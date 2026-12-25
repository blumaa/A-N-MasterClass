// Supabase Repo: clubs (G32). Semantics mirror src/lib/data/fake/fakeClubRepo.ts; rules live in
// *_clubs.sql (club_members policies, club_members_published, group and channel triggers).
import type { Repo } from '@/lib/data/repo';
import type { ClubEmail, ClubMember } from '@/lib/data/types';
import { check, toDate, unwrap, type RepoCtx, type Row } from './context';

export type ClubRepo = Pick<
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

const toClubMember = (r: Row<'club_members'>): ClubMember => ({
  clubId: r.club_id,
  profileId: r.profile_id,
  joinedAt: toDate(r.joined_at),
  emailReminders: r.email_reminders,
  emailMessages: r.email_messages,
});

const toClubEmail = (r: Row<'club_emails'>): ClubEmail => ({
  id: r.id,
  clubId: r.club_id,
  sentBy: r.sent_by,
  subject: r.subject,
  body: r.body,
  createdAt: toDate(r.created_at),
  sent: r.sent,
  failed: r.failed,
});

export function createClubRepo({ db }: RepoCtx): ClubRepo {
  const rows = async (column: 'club_id' | 'profile_id', value: string) =>
    unwrap(await (await db()).from('club_members').select('*').eq(column, value).order('joined_at')).map(toClubMember);
  return {
    clubMembers: (clubId) => rows('club_id', clubId),
    clubsJoined: (profileId) => rows('profile_id', profileId),
    async joinClub(clubId, profileId) {
      const row = { club_id: clubId, profile_id: profileId };
      check(await (await db()).from('club_members').upsert(row, { onConflict: 'club_id,profile_id', ignoreDuplicates: true }));
    },
    async leaveClub(clubId, profileId) {
      check(await (await db()).from('club_members').delete().eq('club_id', clubId).eq('profile_id', profileId));
    },
    // Group, channels and meetings go with it (access_groups_drop_content).
    async deleteClub(id) {
      check(await (await db()).from('products').delete().eq('id', id).eq('kind', 'club'));
    },
    async setClubEmails(clubId, profileId, { emailReminders, emailMessages }) {
      const patch = { email_reminders: emailReminders, email_messages: emailMessages };
      check(await (await db()).from('club_members').update(patch).eq('club_id', clubId).eq('profile_id', profileId));
    },
    async clubEmails(clubId) {
      return unwrap(await (await db()).from('club_emails').select('*').eq('club_id', clubId).order('created_at', { ascending: false })).map(toClubEmail);
    },
    async addClubEmail({ clubId, sentBy, subject, body }) {
      const row = { club_id: clubId, sent_by: sentBy, subject, body };
      return toClubEmail(unwrap(await (await db()).from('club_emails').insert(row).select('*').single()));
    },
    async finishClubEmail(id, counts) {
      check(await (await db()).from('club_emails').update(counts).eq('id', id));
    },
    // Rows that are there already are skipped and not returned, so two runs never both get a person.
    async claimClubReminders({ clubId, meetupId, occurrence }, profileIds) {
      const rows = profileIds.map((p) => ({ club_id: clubId, profile_id: p, meetup_id: meetupId, occurrence }));
      if (rows.length === 0) return [];
      const claim = { onConflict: 'profile_id,meetup_id,occurrence', ignoreDuplicates: true };
      return unwrap(await (await db()).from('club_reminders_sent').upsert(rows, claim).select('profile_id')).map((r) => r.profile_id);
    },
  };
}
