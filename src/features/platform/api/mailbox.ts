// Mailbox an organization sends from (G49). Set by any admin of its spaces; saved only after a real email went through it.
import { isHubSpace } from '@/config/platform';
import { viewerCan, type Viewer } from '@/lib/auth/viewer';
import type { CommandResult } from '@/lib/data/commandResult';
import type { Repo } from '@/lib/data/repo';
import type { OrganizationMail } from '@/lib/data/types';
import { renderEmail } from '@/lib/email/layout';
import type { Mail } from '@/lib/email/mail';
import type { MailServer } from '@/lib/email/smtpServer';
import type { MailboxInput } from '../mailboxForms';

export type MailboxDeps = {
  /** As the person: SQL checks the right and writes the history. */
  repo: Repo;
  storedPassword: (organizationId: string) => Promise<string | null>;
  /** Signs in to the mailbox and sends; throws when either fails. */
  tryOut: (server: MailServer, mail: Mail) => Promise<void>;
};

export const NEEDS_PASSWORD = 'Enter the password of this mailbox.';
export const REFUSED = 'The mail server refused this address or password. Check both. Gmail needs an app password.';
export const UNREACHABLE = 'No answer from this mail server. Check its name and port.';

const runsHub = (viewer: Viewer | null): viewer is Viewer & { profile: NonNullable<Viewer['profile']> } =>
  !!viewer?.profile && isHubSpace(viewer.space) && viewerCan(viewer, 'settings.manage');

/** null: not the hub, or no power there. */
export async function mailbox(repo: Repo, viewer: Viewer | null): Promise<{ mail: OrganizationMail | null } | null> {
  return runsHub(viewer) ? { mail: await repo.organizationMail(viewer.space.id) } : null;
}

const testMail = (name: string, to: string): Mail => ({
  fromName: name,
  to,
  subject: `${name} can send email now`,
  ...renderEmail({
    heading: 'It works',
    body: `Emails from ${name} are sent from this mailbox from now on: joining, new passwords, club news.`,
    footer: { note: 'You get this because you connected the mailbox.' },
  }),
});

export async function saveMailbox({ repo, storedPassword, tryOut }: MailboxDeps, viewer: Viewer | null, input: MailboxInput): Promise<CommandResult> {
  if (!runsHub(viewer)) return { ok: false, error: 'forbidden' };
  const { id: organizationId, name } = viewer.space;
  const { password: typed, ...server } = input;
  const known = await repo.organizationMail(organizationId);
  // A kept password never goes to another server or address (SQL: save_organization_mail).
  const same = known?.host === server.host && known.address === server.address;
  const password = typed ?? (same ? await storedPassword(organizationId) : null);
  if (!password) return { ok: false, error: 'invalid', message: NEEDS_PASSWORD };
  try {
    await tryOut({ ...server, password }, testMail(name, viewer.profile.email));
  } catch (error) {
    // Code only: the server's own words can carry the address.
    const { code } = error as { code?: string };
    console.error('mailbox test failed', { code });
    return { ok: false, error: 'invalid', message: code === 'EAUTH' ? REFUSED : UNREACHABLE };
  }
  await repo.saveOrganizationMail({ organizationId, ...server }, typed);
  return { ok: true };
}
