// Composition root for email. Who sends:
// - an organization, from its own mailbox (G49): everything its members get;
// - the platform, from its mailbox: mail to the platform owner only.
// Null = that mailbox is not connected.
import 'server-only';
import { dataSource } from '@/config/dataSource';
import { linkSecret, platformMailbox } from '@/config/email';
import { getServiceRepo } from '@/lib/data/getRepo';
import type { Mail, Mailer } from './mail';
import { GOOGLE_HOST } from './mailServers';
import { toOutbox } from './outbox';
import { openMailbox, type MailServer } from './smtpServer';

type Open = { version: number; send: Mailer; close: () => void };
const open = new Map<string, Open>();
let platform: Mailer | undefined;

export async function mailerFor(organizationId: string): Promise<Mailer | null> {
  const repo = getServiceRepo();
  const mail = await repo.organizationMail(organizationId);
  if (!mail) return null;
  if (dataSource() === 'fake') return toOutbox(mail.address);
  const version = mail.updatedAt.getTime();
  const known = open.get(organizationId);
  if (known?.version === version) return known.send;
  const password = await repo.organizationMailPassword(organizationId);
  if (password === null) throw new Error('mailbox without a password');
  known?.close();
  const { send, close } = openMailbox({ ...mail, password });
  open.set(organizationId, { version, send, close });
  return send;
}

export const mailConnected = async (organizationId: string): Promise<boolean> => (await getServiceRepo().organizationMail(organizationId)) !== null;

export function platformMailer(): Mailer | null {
  if (dataSource() === 'fake') return toOutbox('platform-mail@example.test');
  const box = platformMailbox();
  return box && (platform ??= openMailbox({ host: GOOGLE_HOST, port: 465, ...box }).send);
}

/** Signs in to the mailbox and sends one email through it. Throws when either fails. */
export async function tryMailbox(server: MailServer, mail: Mail): Promise<void> {
  if (dataSource() === 'fake') return toOutbox(server.address)(mail);
  const { verify, send, close } = openMailbox(server);
  try {
    await verify();
    await send(mail);
  } finally {
    close();
  }
}

/** Signs the "stop these emails" links. Null = not set on this server. */
export const emailLinkSecret = (): string | null => (dataSource() === 'fake' ? 'test-data-only-not-a-secret-000000' : linkSecret());
