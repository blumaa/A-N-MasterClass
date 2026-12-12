'use server';
// Platform Server Actions (G1). Platform host only. Super admin: spaces, domains, people. Creator
// (or super admin): own spaces. The role is checked here and again by RLS / the SQL functions.
import { refresh } from 'next/cache';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { claimAccount } from '@/lib/auth/claimAccount';
import { currentPlatformUser } from '@/lib/auth/currentViewer';
import { startSession } from '@/lib/auth/session';
import { failureMessage } from '@/lib/data/commandResult';
import { getRepo, getServiceRepo } from '@/lib/data/getRepo';
import { claimPath } from '@/lib/routes';
import { headersOrigin } from '@/lib/tenancy/origin';
import { spaceLinkBySlug } from './api/addresses';
import { studioHandoffUrl } from './api/handoff';
import { runCreatorCommand } from './api/creator';
import { runPeopleCommand } from './api/people';
import type { PlatformResult } from './api/result';
import { runPlatformCommand } from './api/spaces';
import { parsePlatformCommand, type CreatorCommand, type PeopleCommand, type PlatformCommand } from './forms';
import { platformClaimPath, platformPasswordHref, platformSignInHref, platformSpacesHref } from '@/lib/platformPaths';

export type PlatformFormState = { message: string } | null;
/** A one-time sign-in link to copy (no email provider yet). slug: the space it signs into (none =
 *  the platform). url null: that space has no address yet, so no working link exists. */
export type LinkFormState = { message: string } | { slug?: string; url: string | null } | null;

const FORBIDDEN = 'Only platform admins can do this.';

const isCreatorCommand = (c: PlatformCommand): c is CreatorCommand => c.op === 'createOwn' || c.op === 'setOwnStatus';
const isPeopleCommand = (c: PlatformCommand): c is PeopleCommand =>
  c.op === 'addPerson' || c.op === 'setRole' || c.op === 'personLink';

async function run(form: FormData): Promise<PlatformResult | { ok: false; message: string }> {
  const parsed = parsePlatformCommand(form);
  if (!parsed.ok) return { ok: false, message: parsed.message };
  const user = await currentPlatformUser();
  if (!user) return { ok: false, message: FORBIDDEN };
  const command = parsed.command;
  if (isCreatorCommand(command)) return runCreatorCommand(getRepo(), command, user.profile.id);
  if (user.role !== 'admin') return { ok: false, message: FORBIDDEN };
  if (isPeopleCommand(command)) return runPeopleCommand(getRepo(), command, user.profile.id, new Date());
  return runPlatformCommand(getRepo(), command, new Date());
}

const message = (result: Exclude<Awaited<ReturnType<typeof run>>, { ok: true }>) =>
  'error' in result ? failureMessage(result, FORBIDDEN) : result.message;

/** Status, domain, role and own-space changes. */
export async function platformAction(_prev: PlatformFormState, form: FormData): Promise<PlatformFormState> {
  const result = await run(form);
  if (!result.ok) return { message: message(result) };
  refresh();
  return null;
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

/** Creator's new own space: back to the spaces list, where it now shows. */
export async function platformCreateOwnAction(_prev: PlatformFormState, form: FormData): Promise<PlatformFormState> {
  const result = await run(form);
  if (!result.ok) return { message: message(result) };
  redirect(platformSpacesHref);
}

/** Form post, not a link click: link scanners that open links never use the token up. */
export async function platformClaimAccountAction(form: FormData): Promise<void> {
  const token = String(form.get('token') ?? '');
  const profileId = await claimAccount(getServiceRepo(), null, token, new Date());
  if (!profileId) redirect(`${platformClaimPath(token)}?error=1`);
  await startSession(profileId);
  redirect(platformPasswordHref);
}

/** Open Studio on a space, already signed in there (hand-off). Form post, not a link: only a click
 *  makes a token (no prefetch). The platform session decides who; the token signs in only them. */
export async function openStudioAction(form: FormData): Promise<void> {
  const user = await currentPlatformUser();
  if (!user) redirect(platformSignInHref);
  const origin = headersOrigin(await headers());
  const url = await studioHandoffUrl(getRepo(), origin, String(form.get('slug') ?? ''), user.profile.id, new Date());
  redirect(url ?? platformSpacesHref);
}
