// Closing an organization (G50): what is left to do after the switch. Repeatable: right after closing, by the
// retry button, and daily (cron). One failure is logged and never stops the others.
import type { Repo } from '@/lib/data/repo';
import type { OrganizationClosing, Subscription } from '@/lib/data/types';
import { isHubSpace } from '@/config/platform';
import { renderEmail } from '@/lib/email/layout';
import { sendAll, type Mail, type Mailer } from '@/lib/email/mail';
import { formatDate } from '@/lib/format/date';
import type { ClosingCommand } from '../closingForms';
import { guarded, type PlatformResult } from './result';

/** running: subscriptions that still charge someone. untold: members without the email. */
export type ClosingLeft = { running: number; untold: number };

export type ClosingDeps = {
  /** Cancels one subscription at PayPal and here. */
  stop: (sub: Subscription, now: Date) => Promise<void>;
  /** The organization's own mailbox; null = not connected. Opened after the charges stopped: it can throw. */
  mailer: () => Promise<Mailer | null>;
  name: string;
  /** Null: it has no address, so the email has no button. */
  address: string | null;
};

const PAYPAL_CALLS = 5;
const PEOPLE = 50;
/** People told per run: Gmail allows about 500 emails a day. The daily run tells the rest. */
const ROUNDS = 8;

export function closingMail({ name, address }: Pick<ClosingDeps, 'name' | 'address'>, accessUntil: Date, to: string): Mail {
  const end = formatDate(accessUntil);
  return {
    fromName: name,
    to,
    subject: `${name} closes on ${end}`,
    ...renderEmail({
      heading: `${name} is closing`,
      body: [
        `Everything you have there stays open until ${end}. After that date nothing opens.`,
        'Nothing new can be bought or joined. We stop every subscription and payment plan; you do nothing.',
        'Want a copy of your own data? Sign in, then open Settings, Account.',
      ].join('\n\n'),
      button: address ? { href: address, label: `Open ${name}` } : undefined,
      footer: { note: `You get this email once, because you are a member of ${name}.` },
    }),
  };
}

export async function closingLeft(service: Repo, organizationId: string): Promise<ClosingLeft> {
  const [running, untold] = await Promise.all([service.runningSubscriptions(organizationId), service.untoldPeople(organizationId)]);
  return { running: running.length, untold };
}

async function stopAll(service: Repo, organizationId: string, stop: ClosingDeps['stop'], now: Date): Promise<void> {
  const running = await service.runningSubscriptions(organizationId);
  for (let i = 0; i < running.length; i += PAYPAL_CALLS) {
    const batch = running.slice(i, i + PAYPAL_CALLS);
    const results = await Promise.allSettled(batch.map((sub) => stop(sub, now)));
    results.forEach((r, n) => {
      if (r.status === 'rejected') console.error('subscription not stopped', { id: batch[n].id, reason: r.reason });
    });
  }
}

async function tellAll(service: Repo, closing: OrganizationClosing, deps: ClosingDeps, send: Mailer): Promise<void> {
  const refused: string[] = [];
  for (let round = 0; round < ROUNDS; round += 1) {
    const people = await service.claimClosingNotices(closing.organizationId, PEOPLE);
    await Promise.all(
      people.map(async ({ profileId, email }) => {
        const { failed } = await sendAll([closingMail(deps, closing.accessUntil, email)], send);
        if (failed) refused.push(profileId);
      }),
    );
    if (people.length < PEOPLE) break;
  }
  // Released at the end: a refused person is not picked again in this run.
  for (const profileId of refused) await service.releaseClosingNotice(closing.organizationId, profileId);
}

export async function continueClosing(service: Repo, closing: OrganizationClosing, deps: ClosingDeps, now: Date): Promise<ClosingLeft> {
  await stopAll(service, closing.organizationId, deps.stop, now);
  if (now < closing.accessUntil) {
    const mailer = await deps.mailer();
    if (mailer) await tellAll(service, closing, deps, mailer);
  }
  return closingLeft(service, closing.organizationId);
}

/** What the platform owner sees about a closed organization. */
export type ClosingState = Omit<OrganizationClosing, 'organizationId'> & { /** Members are out: it can be deleted. */ ended: boolean; left: ClosingLeft };

export async function closingState(service: Repo, organizationId: string, now: Date): Promise<ClosingState | null> {
  const closing = await service.organizationClosing(organizationId);
  if (!closing) return null;
  const { closedAt, accessUntil } = closing;
  return { closedAt, accessUntil, ended: now >= accessUntil, left: await closingLeft(service, organizationId) };
}

/** The switch itself, as the platform owner (SQL checks again). finish: stops charges and tells members. */
export function runClosingCommand(repo: Repo, command: ClosingCommand, finish: (closing: OrganizationClosing) => Promise<unknown>): Promise<PlatformResult> {
  return guarded(async () => {
    const hub = await repo.spaceBySlug(command.slug);
    if (!hub || !isHubSpace(hub)) return { ok: false, error: 'not_found' };
    if (command.op === 'deleteOrganization') {
      await repo.deleteOrganization(hub.id);
      return { ok: true };
    }
    if (command.op === 'closeOrganization') await repo.closeOrganization(hub.id);
    const closing = await repo.organizationClosing(hub.id);
    if (!closing) return { ok: false, error: 'not_found' };
    await finish(closing);
    return { ok: true, slug: hub.slug };
  });
}
