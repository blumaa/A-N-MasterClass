'use server';
// Join and forgot password: both end in an email. The answer and its timing are the same for a known
// and an unknown email (all lookups run after the response), so nobody can test who has a login.
import { after } from 'next/server';
import { PLATFORM_NAME, isHubSpace } from '@/config/platform';
import { actionViewer } from '@/lib/auth/actionViewer';
import { getServiceRepo } from '@/lib/data/getRepo';
import { sendAll, type Mail, type Mailer } from '@/lib/email/mail';
import { mailerFor, platformMailer } from '@/lib/email/mailers';
import { safeNext } from '@/lib/routes';
import { requestPlatformOrigin } from '@/lib/tenancy/requestPlatformOrigin';
import { requestOrigin } from '@/lib/tenancy/requestOrigin';
import { joinMail, LINK_HOURS, resetMail, type MailSite } from './api/accountEmails';
import { parseEmail } from './forms';

/** message: refused. sent: what to tell the person instead of the form. */
export type EmailFormState = { message: string } | { sent: string } | null;

type Compose = typeof joinMail;

function sendAfter(send: Mailer, compose: () => Promise<Mail | null>): void {
  after(async () => {
    const mail = await compose();
    if (mail) await sendAll([mail], send);
  });
}

function answer(form: FormData, send: Mailer | null, site: MailSite, compose: Compose, words: { closed: string; sent: (email: string) => string }): EmailFormState {
  const input = parseEmail(form);
  if (!input.ok) return { message: input.message };
  if (!send) return { message: words.closed };
  const next = safeNext(form.get('next'));
  sendAfter(send, () => compose(getServiceRepo(), site, input.email, next, new Date()));
  return { sent: words.sent(input.email) };
}

const FORGOT = {
  closed: 'This site cannot send email yet. Ask the team for a sign-in link.',
  sent: (email: string) => `If ${email} has a login, we sent it a link to set a new password. It works for ${LINK_HOURS} hours.`,
};

/** Join an organization free (G29, G45), on its own address. */
export async function joinAction(_prev: EmailFormState, form: FormData): Promise<EmailFormState> {
  const viewer = await actionViewer();
  const hub = viewer?.space;
  if (!hub || viewer.closing || !isHubSpace(hub)) return { message: 'Joining is closed right now.' };
  return answer(form, await mailerFor(hub.id), { spaceId: hub.id, name: hub.name, origin: await requestOrigin() }, joinMail, {
    closed: 'Joining opens soon. Please come back later.',
    sent: (email) => `We sent a link to ${email}. Open it to finish joining. It works for ${LINK_HOURS} hours.`,
  });
}

/** Any space or organization: the link signs in where it was asked for. */
export async function forgotAction(_prev: EmailFormState, form: FormData): Promise<EmailFormState> {
  const space = (await actionViewer())?.space;
  if (!space) return { message: FORGOT.closed };
  return answer(form, await mailerFor(space.organizationId), { spaceId: space.id, name: space.name, origin: await requestOrigin() }, resetMail, FORGOT);
}

/** Platform host: its admins, from the platform's own mailbox. */
export async function platformForgotAction(_prev: EmailFormState, form: FormData): Promise<EmailFormState> {
  return answer(form, platformMailer(), { spaceId: null, name: PLATFORM_NAME, origin: await requestPlatformOrigin() }, resetMail, FORGOT);
}
