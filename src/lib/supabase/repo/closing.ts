// Supabase Repo: closing an organization (G50). Rules live in *_closing.sql.
import type { Repo } from '@/lib/data/repo';
import type { OrganizationClosing } from '@/lib/data/types';
import type { Database } from '@/lib/db/database.types';
import { check, everyRow, toDate, unwrap, unwrapMaybe, type RepoCtx } from './context';
import { toSubscription } from './mapCommerce';

export type ClosingRepo = Pick<
  Repo,
  'organizationClosing' | 'closings' | 'closeOrganization' | 'claimClosingNotices' | 'releaseClosingNotice' | 'untoldPeople' | 'runningSubscriptions' | 'organizationPeople' | 'deleteOrganization'
>;

const toClosing = (r: Database['public']['Tables']['organization_closing']['Row']): OrganizationClosing => ({
  organizationId: r.organization_id,
  closedAt: toDate(r.closed_at),
  accessUntil: toDate(r.access_until),
});

export function createClosingRepo({ db, admin }: RepoCtx): ClosingRepo {
  return {
    async organizationClosing(organizationId) {
      const row = unwrapMaybe(await (await db()).from('organization_closing').select('*').eq('organization_id', organizationId).maybeSingle());
      return row && toClosing(row);
    },
    async closings() {
      return unwrap(await (await db()).from('organization_closing').select('*').order('closed_at')).map(toClosing);
    },
    // Both run as the person: the functions read auth.uid().
    async closeOrganization(organizationId) {
      check(await (await db()).rpc('close_organization', { target_organization: organizationId }));
    },
    async deleteOrganization(organizationId) {
      check(await (await db()).rpc('delete_organization', { target_organization: organizationId }));
    },
    async claimClosingNotices(organizationId, limit) {
      const rows = unwrap(await admin().rpc('claim_closing_notices', { target_organization: organizationId, max_people: limit }));
      return rows.map((r) => ({ profileId: r.profile_id, email: r.email }));
    },
    async releaseClosingNotice(organizationId, profileId) {
      check(
        await admin().from('person_profiles').update({ closing_told_at: null }).eq('organization_id', organizationId).eq('profile_id', profileId),
      );
    },
    async runningSubscriptions(organizationId) {
      const supabase = admin();
      const rows = await everyRow((from, to) =>
        supabase
          .from('subscriptions')
          .select('*, spaces!inner(organization_id)')
          .eq('spaces.organization_id', organizationId)
          .in('status', ['active', 'past_due'])
          .order('id')
          .range(from, to),
      );
      return rows.map(toSubscription);
    },
    async organizationPeople(organizationId) {
      const supabase = admin();
      const rows = await everyRow((from, to) =>
        supabase
          .from('person_profiles')
          .select('profile_id, display_name, bio, avatar_path, profiles!inner(email)')
          .eq('organization_id', organizationId)
          .order('display_name')
          .order('profile_id')
          .range(from, to),
      );
      return rows.map((r) => ({ profileId: r.profile_id, displayName: r.display_name, bio: r.bio, avatarPath: r.avatar_path, email: r.profiles.email }));
    },
    async untoldPeople(organizationId) {
      const { count, error } = await admin()
        .from('person_profiles')
        .select('*', { count: 'exact', head: true })
        .eq('organization_id', organizationId)
        .is('closing_told_at', null);
      if (error) throw error;
      return count ?? 0;
    },
  };
}
