'use server';
// Platform Server Actions (G1). Platform host only, except joinAction: spaces, domains, people. Platform
// admin is checked here and again by RLS / the SQL functions.
import { refresh } from 'next/cache';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { isHubSpace } from '@/config/platform';
import { actionViewer } from '@/lib/auth/actionViewer';
import { claimAccount } from '@/lib/auth/claimAccount';
import { currentPlatformAdmin } from '@/lib/auth/currentViewer';
import { sessionsEnabled, startSession } from '@/lib/auth/session';
import { failureMessage } from '@/lib/data/commandResult';
import { getRepo, getServiceRepo } from '@/lib/data/getRepo';
import { claimPath, safeNext, setPasswordFor, setPasswordHref } from '@/lib/routes';
import { headersOrigin } from '@/lib/tenancy/origin';
import { spaceLinkBySlug } from './api/addresses';
import { joinHub } from './api/join';
import { runOrganizationCommand } from './api/organizations';
import { runPeopleCommand } from './api/people';
import type { PlatformResult } from './api/result';
import { runPlatformCommand } from './api/spaces';
import { parseJoinEmail, parsePlatformCommand, type OrganizationCommand, type PeopleCommand, type PlatformCommand } from './forms';
import { platformClaimPath, platformOrganizationHref, platformPasswordHref } from '@/lib/platformPaths';

export type PlatformFormState = { message: string } | null;
/** A one-time sign-in link to copy (no email provider yet). slug: the space it signs into (none =
 *  the platform). url null: that space has no address yet, so no working link exists. */
export type LinkFormState = { message: string } | { slug?: string; url: string | null } | null;

const FORBIDDEN = 'Only platform admins can do this.';

const isPeopleCommand = (c: PlatformCommand): c is PeopleCommand =>
  c.op === 'addPerson' || c.op === 'setAdmin' || c.op === 'personLink';

const isOrganizationCommand = (c: PlatformCommand): c is OrganizationCommand =>
  c.op === 'createOrganization' || c.op === 'disconnect' || c.op === 'connect';

async function run(form: FormData): Promise<PlatformResult | { ok: false; message: string }> {
  const parsed = parsePlatformCommand(form);
  if (!parsed.ok) return { ok: false, message: parsed.message };
  const admin = await currentPlatformAdmin();
  if (!admin) return { ok: false, message: FORBIDDEN };
  const command = parsed.command;
  if (isPeopleCommand(command)) return runPeopleCommand(getRepo(), command, admin.id, new Date());
  if (isOrganizationCommand(command)) return runOrganizationCommand(getRepo(), command);
  return runPlatformCommand(getRepo(), command, new Date());
}

const message = (result: Exclude<Awaited<ReturnType<typeof run>>, { ok: true }>) =>
  'error' in result ? failureMessage(result, FORBIDDEN) : result.message;

/** Status, domain and people changes. */
export async function platformAction(_prev: PlatformFormState, form: FormData): Promise<PlatformFormState> {
  const result = await run(form);
  if (!result.ok) return { message: message(result) };
  refresh();
  return null;
}

/** New organization: opens its page. */
export async function newOrganizationAction(_prev: PlatformFormState, form: FormData): Promise<PlatformFormState> {
  const result = await run(form);
  if (!result.ok) return { message: message(result) };
  redirect(platformOrganizationHref(result.slug ?? ''));
}

/** New space, add person, or a fresh sign-in link for an owner or a person: each answers with the
 *  link. Space links open on the space's address, person links on the platform host. */
export async function platformLinkAction(_prev: LinkFormState, form: FormData): Promise<LinkFormState> {
  const result = await run(form);
  if (!result.ok) return { message: message(result) };
  if (!result.claimToken) return { message: 'No sign-in link was made. Try again.' };
  refresh();
  const origin = headersOrigin(await headers());
  if (!result.slug) return { url: origin + platformClaimPath(result.claimToken) };
  const address = (await spaceLinkBySlug(getRepo(), origin, result.slug))?.address ?? null;
  return { slug: result.slug, url: address ? address + claimPath(result.claimToken) : null };
}

/** Form post, not a link click: link scanners that open links never use the token up. */
export async function platformClaimAccountAction(form: FormData): Promise<void> {
  const token = String(form.get('token') ?? '');
  const profileId = await claimAccount(getServiceRepo(), null, token, new Date());
  if (!profileId) redirect(`${platformClaimPath(token)}?error=1`);
  await startSession(profileId);
  redirect(platformPasswordHref);
}

const JOIN_REFUSED = { exists: 'That email already has an account. Sign in instead.' };

/** Organization host, not the platform: join it free (G29, G45): new account signed in at once, then sets a password (G4 way), then `next` or Home. */
export async function joinAction(_prev: PlatformFormState, form: FormData): Promise<PlatformFormState> {
  if (!sessionsEnabled()) return { message: 'Joining needs Supabase.' };
  const email = parseJoinEmail(form);
  if (!email) return { message: 'Enter your email.' };
  const hub = (await actionViewer())?.space;
  if (!hub || !isHubSpace(hub)) return { message: 'Joining is closed right now.' };
  const result = await joinHub(getServiceRepo(), hub, email);
  if (!result.ok) return { message: JOIN_REFUSED[result.reason] };
  await startSession(result.profileId);
  const next = safeNext(form.get('next'));
  redirect(next ? setPasswordFor(next) : setPasswordHref);
}
