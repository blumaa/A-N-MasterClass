// Supabase Repo: clubs (G32). Semantics mirror src/lib/data/fake/fakeClubRepo.ts; rules live in
// *_clubs.sql (club_members policies, club_members_published, group and channel triggers).
import type { Repo } from '@/lib/data/repo';
import type { ClubMember } from '@/lib/data/types';
import { check, toDate, unwrap, type RepoCtx, type Row } from './context';

export type ClubRepo = Pick<Repo, 'clubMembers' | 'clubsJoined' | 'joinClub' | 'leaveClub' | 'deleteClub'>;

const toClubMember = (r: Row<'club_members'>): ClubMember => ({ clubId: r.club_id, profileId: r.profile_id, joinedAt: toDate(r.joined_at) });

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
  };
}
