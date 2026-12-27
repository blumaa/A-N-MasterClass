// Mailbox of each organization (G49) in the fake repo. Same rules as *_organization_email.sql;
// "settings.manage on the hub" is checked by the callers (the fake has no session).
import { isHubSpace } from '@/config/platform';
import { ConstraintError, MAILBOX_NEEDS_PASSWORD, NOT_AN_ORGANIZATION } from '../errors';
import type { Repo } from '../repo';
import type { Db } from './db';

type MailRepo = Pick<Repo, 'organizationMail' | 'saveOrganizationMail' | 'organizationMailPassword' | 'lastEmailedLinkAt'>;

export function createFakeMailRepo(db: Db): MailRepo {
  return {
    async organizationMail(organizationId) {
      const row = db.organizationMail.find((m) => m.organizationId === organizationId);
      return row ? { ...row } : null;
    },
    async saveOrganizationMail(row, password) {
      const { organizationId } = row;
      if (!db.spaces.some((s) => s.id === organizationId && isHubSpace(s))) throw new ConstraintError(NOT_AN_ORGANIZATION);
      const known = db.organizationMail.find((m) => m.organizationId === organizationId);
      // A kept password never goes to another server.
      if (password === null && (known?.host !== row.host || known.address !== row.address)) throw new ConstraintError(MAILBOX_NEEDS_PASSWORD);
      db.organizationMail = [...db.organizationMail.filter((m) => m.organizationId !== organizationId), { ...row, updatedAt: new Date() }];
      if (password === null) return;
      db.mailSecrets = [...db.mailSecrets.filter((s) => s.organizationId !== organizationId), { organizationId, password }];
    },
    organizationMailPassword: async (organizationId) => db.mailSecrets.find((s) => s.organizationId === organizationId)?.password ?? null,
    async lastEmailedLinkAt(spaceId, profileId) {
      const times = db.claimTokens.flatMap((t) => (t.spaceId === spaceId && t.profileId === profileId && t.emailedAt ? [t.emailedAt] : []));
      return times.reduce<Date | null>((max, t) => (max && max >= t ? max : t), null);
    },
  };
}
