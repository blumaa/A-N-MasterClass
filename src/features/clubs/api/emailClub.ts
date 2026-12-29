// Email a club's members by hand (Studio > Clubs > Email). Gate: products.edit (G15).
// Only members who keep "Club messages" on get it, one email each.
import { viewerCan, type Viewer } from '@/lib/auth/viewer';
import type { CommandFailure } from '@/lib/data/commandResult';
import { organizationNames, UNKNOWN_NAME } from '@/lib/data/names';
import type { Repo } from '@/lib/data/repo';
import type { ClubEmail } from '@/lib/data/types';
import { sendAll } from '@/lib/email/mail';
import { clubHref } from '../paths';
import { clubMail, type ClubMailer } from './clubMail';
import { clubOf } from './studio';

export type EmailClubCommand = { op: 'test' | 'send'; clubId: string; subject: string; body: string };
export type EmailClubResult = { ok: true; message: string } | CommandFailure;
export type SentClubEmail = ClubEmail & { by: string };
export type ClubEmailing = { /** Members who want club messages. */ recipients: number; sent: SentClubEmail[] };

export const NOT_SET_UP = "No mailbox is connected yet. An admin connects one in the community's Studio, under Email.";

const people = (n: number): string => (n === 1 ? '1 member' : `${n} members`);

const wanting = async (repo: Repo, clubId: string): Promise<string[]> =>
  (await repo.clubMembers(clubId)).filter((m) => m.emailMessages).map((m) => m.profileId);

export async function clubEmailing(repo: Repo, viewer: Viewer, clubId: string): Promise<ClubEmailing | null> {
  if (!viewerCan(viewer, 'products.edit') || !(await clubOf(repo, viewer.space.id, clubId))) return null;
  const [ids, emails, names] = await Promise.all([wanting(repo, clubId), repo.clubEmails(clubId), organizationNames(repo, viewer.space)]);
  return { recipients: ids.length, sent: emails.map((e) => ({ ...e, by: (e.sentBy && names.get(e.sentBy)) || UNKNOWN_NAME })) };
}

const invalid = (message: string): EmailClubResult => ({ ok: false, error: 'invalid', message });

/** `service` reads addresses (staff never see them) and writes the counts. */
export async function emailClub(repo: Repo, service: Repo, viewer: Viewer, c: EmailClubCommand, mailer: ClubMailer | null): Promise<EmailClubResult> {
  if (!viewer.profile || !viewerCan(viewer, 'products.edit')) return { ok: false, error: 'forbidden' };
  const { space, profile } = viewer;
  const club = await clubOf(repo, space.id, c.clubId);
  if (!club) return { ok: false, error: 'not_found' };
  if (!mailer) return invalid(NOT_SET_UP);
  const content = { subject: c.subject, body: c.body, button: { path: clubHref(club.slug), label: 'Open club' } };

  if (c.op === 'test') {
    const { sent } = await sendAll([clubMail(mailer, { space, club }, profile, content, null)], mailer.send);
    return sent === 1 ? { ok: true, message: 'Test sent to your email' } : invalid('The test could not be sent. Try again in a few minutes.');
  }

  if (club.status !== 'published') return invalid('Publish the club first. The email links to its page.');
  const ids = await wanting(repo, club.id);
  if (ids.length === 0) return invalid('No member wants club messages right now.');
  const [to, email] = await Promise.all([
    service.profilesByIds(ids),
    repo.addClubEmail({ clubId: club.id, sentBy: profile.id, subject: c.subject, body: c.body }),
  ]);
  const counts = await sendAll(
    to.map((person) => clubMail(mailer, { space, club }, person, content, 'messages')),
    mailer.send,
  );
  await service.finishClubEmail(email.id, counts);
  if (counts.sent === 0) return invalid('No email could be sent. Try again later.');
  return { ok: true, message: `Sent to ${people(counts.sent)}${counts.failed > 0 ? `, ${counts.failed} not sent` : ''}` };
}
