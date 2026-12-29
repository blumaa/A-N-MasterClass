// Supabase Repo: mailbox of each organization (G49). Rules live in *_organization_email.sql.
import type { Repo } from '@/lib/data/repo';
import type { MailPort } from '@/lib/data/types';
import { check, toDate, unwrapMaybe, type RepoCtx } from './context';

export type MailRepo = Pick<Repo, 'organizationMail' | 'saveOrganizationMail' | 'organizationMailPassword' | 'lastEmailedLinkAt'>;

export function createMailRepo({ db, admin }: RepoCtx): MailRepo {
  return {
    async organizationMail(organizationId) {
      const row = unwrapMaybe(await (await db()).from('organization_mail').select('*').eq('organization_id', organizationId).maybeSingle());
      return row && { organizationId, host: row.host, port: row.port as MailPort, address: row.address, updatedAt: toDate(row.updated_at) };
    },
    // Runs as the person: the function reads auth.uid() for the right to do it and for the history.
    async saveOrganizationMail({ organizationId, host, port, address }, password) {
      check(
        await (await db()).rpc('save_organization_mail', {
          target_organization: organizationId,
          mail_host: host,
          mail_port: port,
          mail_address: address,
          mail_password: password,
        }),
      );
    },
    // Decrypts from Vault: whoever calls, this stays on the secret key.
    async organizationMailPassword(organizationId) {
      return unwrapMaybe(await admin().rpc('organization_mail_secret', { target_organization: organizationId }));
    },
    async lastEmailedLinkAt(spaceId, profileId) {
      const q = admin().from('claim_tokens').select('emailed_at').eq('profile_id', profileId).not('emailed_at', 'is', null);
      const row = unwrapMaybe(
        await (spaceId === null ? q.is('space_id', null) : q.eq('space_id', spaceId)).order('emailed_at', { ascending: false }).limit(1).maybeSingle(),
      );
      return row?.emailed_at ? toDate(row.emailed_at) : null;
    },
  };
}
