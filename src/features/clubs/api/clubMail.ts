// What every club email shares: sender name, links through the organization's address (signed
// in there, handed off to the space), and a signed way to stop this kind of email for this one club.
import type { ClubEmailChoices, Product, Space } from '@/lib/data/types';
import type { EmailSetup } from '@/lib/email/emailSetup';
import { renderEmail, type EmailContent } from '@/lib/email/layout';
import type { Mail } from '@/lib/email/mail';
import { readToken, signToken } from '@/lib/email/token';
import { openSpaceHref } from '@/lib/organizationPaths';
import type { OrganizationSite } from '@/lib/tenancy/organizationSite';
import { clubUnsubscribeApiHref, clubUnsubscribeHref } from '../paths';

/** What sends the club emails of one organization. */
export type ClubMailer = EmailSetup & { organization: OrganizationSite };
/** Null: email not set up, or the organization has no address yet. */
export type ClubMailerOf = (organizationId: string) => Promise<ClubMailer | null>;
export type ClubEmailKind = 'reminders' | 'messages';
export type ClubEmailLink = { clubId: string; profileId: string; kind: ClubEmailKind };

export const CLUB_EMAIL_KINDS: Record<ClubEmailKind, { choice: keyof ClubEmailChoices; label: string }> = {
  reminders: { choice: 'emailReminders', label: 'Meeting reminders' },
  messages: { choice: 'emailMessages', label: 'Club messages' },
};

const PURPOSE = 'club-email';

export const clubEmailToken = ({ clubId, profileId, kind }: ClubEmailLink, secret: string): string =>
  signToken([clubId, profileId, kind].join(':'), PURPOSE, secret);

export function readClubEmailToken(token: string, secret: string): ClubEmailLink | null {
  const [clubId, profileId, kind] = readToken(token, PURPOSE, secret)?.split(':') ?? [];
  if (!clubId || !profileId || (kind !== 'reminders' && kind !== 'messages')) return null;
  return { clubId, profileId, kind };
}

type Content = { subject: string; body: string; button: { path: string; label: string } };

/** `kind` null = a test to staff: nothing to stop. */
export function clubMail(
  { organization: { name, origin }, secret }: Pick<ClubMailer, 'organization' | 'secret'>,
  { space, club }: { space: Space; club: Product },
  to: { id: string; email: string },
  { subject, body, button }: Content,
  kind: ClubEmailKind | null,
): Mail {
  const token = kind && clubEmailToken({ clubId: club.id, profileId: to.id, kind }, secret);
  const footer: EmailContent['footer'] =
    token === null
      ? { note: 'Test email. Members also get a link here to stop these emails.' }
      : {
          note: `You get this because you joined ${club.title} at ${space.name}.`,
          link: { href: `${origin}${clubUnsubscribeHref(token)}`, label: `Stop ${CLUB_EMAIL_KINDS[kind!].label.toLowerCase()} from this club` },
        };
  return {
    fromName: `${space.name} (${name})`,
    to: to.email,
    subject,
    ...renderEmail({ heading: subject, body, button: { href: `${origin}${openSpaceHref(space.slug, button.path)}`, label: button.label }, footer }),
    ...(token === null ? {} : { unsubscribeUrl: `${origin}${clubUnsubscribeApiHref(token)}` }),
  };
}
