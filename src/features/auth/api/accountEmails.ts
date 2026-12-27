// Join and forgot-password emails (G46). The page always answers the same; only the mailbox owner
// learns whether an email has a login. No email names another site.
import { issueClaimLink } from '@/lib/auth/claimLinks';
import { asPlatformAdmin } from '@/lib/auth/platformUser';
import type { Repo } from '@/lib/data/repo';
import { renderEmail, type EmailContent } from '@/lib/email/layout';
import type { Mail } from '@/lib/email/mail';
import { platformClaimPath } from '@/lib/platformPaths';
import { claimPath, signInFor, signInHref } from '@/lib/routes';

/** spaceId null: the platform's own admin area. */
export type MailSite = { spaceId: string | null; name: string; origin: string };

export const LINK_HOURS = 24;
const HOUR = 3_600_000;
/** One person gets at most one of these emails per site in this time. */
const QUIET_MS = 5 * 60_000;

const compose = (site: MailSite, to: string, subject: string, content: Omit<EmailContent, 'footer'>, note: string): Mail => ({
  fromName: site.name,
  to,
  subject,
  ...renderEmail({ ...content, footer: { note } }),
});

/** Null: this person got one a moment ago. */
async function freshLink(repo: Repo, site: MailSite, profileId: string, next: string | null, now: Date): Promise<string | null> {
  const last = await repo.lastEmailedLinkAt(site.spaceId, profileId);
  if (last && now.getTime() - last.getTime() < QUIET_MS) return null;
  const token = await issueClaimLink(repo, { spaceId: site.spaceId, profileId }, now, { ttlMs: LINK_HOURS * HOUR, emailed: true });
  return site.origin + (site.spaceId === null ? platformClaimPath(token) : claimPath(token, next));
}

const NOT_YOU = 'Not you? Ignore this email. Nothing changes.';

/** New email: a login is made and the link opens it. Known email: sign in, or set a new password. */
export async function joinMail(repo: Repo, site: MailSite, email: string, next: string | null, now: Date): Promise<Mail | null> {
  const known = await repo.profileByEmail(email);
  const { id } = known ?? (await repo.createProfile(email));
  const link = await freshLink(repo, site, id, next, now);
  if (!link) return null;
  if (!known) {
    return compose(
      site,
      email,
      `Finish joining ${site.name}`,
      {
        heading: `Finish joining ${site.name}`,
        body: `One step left: confirm your email and choose a password.\n\nThe link works once, for ${LINK_HOURS} hours.`,
        button: { href: link, label: 'Finish joining' },
      },
      NOT_YOU,
    );
  }
  return compose(
    site,
    email,
    `Your login for ${site.name}`,
    {
      heading: `Your login for ${site.name}`,
      body: `You asked to join ${site.name}. This email address already has a login: sign in with your password.\n\nNo password, or forgot it? Set a new one here (works once, for ${LINK_HOURS} hours): ${link}`,
      button: { href: site.origin + (next ? signInFor(next) : signInHref), label: 'Sign in' },
    },
    NOT_YOU,
  );
}

/** Null: no login with this email (platform: not one of its admins), or one was sent a moment ago. */
export async function resetMail(repo: Repo, site: MailSite, email: string, next: string | null, now: Date): Promise<Mail | null> {
  const profile = await repo.profileByEmail(email);
  if (!profile || (site.spaceId === null && !(await asPlatformAdmin(repo, profile.id)))) return null;
  const link = await freshLink(repo, site, profile.id, next, now);
  if (!link) return null;
  return compose(
    site,
    email,
    `Set a new password for ${site.name}`,
    {
      heading: 'Set a new password',
      body: `Use this link to sign in to ${site.name} and choose a new password.\n\nIt works once, for ${LINK_HOURS} hours.`,
      button: { href: link, label: 'Set a new password' },
    },
    NOT_YOU,
  );
}
