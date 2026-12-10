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
import { runCreatorCommand } from './api/creator';
import { runPeopleCommand } from './api/people';
import type { PlatformResult } from './api/result';
import { runPlatformCommand } from './api/spaces';
import { parsePlatformCommand, type CreatorCommand, type PeopleCommand, type PlatformCommand } from './forms';
import { platformClaimPath, platformPasswordHref } from '@/lib/platformPaths';

export type PlatformFormState = { message: string } | null;
/** claimUrl: one-time owner sign-in link to copy (no email yet); null when the space has no address. */
export type ClaimFormState = { message: string } | { slug: string; claimUrl: string | null } | null;
/** claimUrl: one-time platform sign-in link for a new account; absent for an existing account. */
export type PersonFormState = { message: string } | { added: true; claimUrl?: string } | null;

const FORBIDDEN = 'Only platform admins can do this.';

const isCreatorCommand = (c: PlatformCommand): c is CreatorCommand => c.op === 'createOwn' || c.op === 'setOwnStatus';
const isPeopleCommand = (c: PlatformCommand): c is PeopleCommand => c.op === 'addPerson' || c.op === 'setRole';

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

/** New space, or a fresh owner claim link: both answer with the link to hand to the owner. */
export async function platformClaimAction(_prev: ClaimFormState, form: FormData): Promise<ClaimFormState> {
  const result = await run(form);
  if (!result.ok) return { message: message(result) };
  if (!result.slug || !result.claimToken) return { message: 'No claim link was made.' };
  const link = await spaceLinkBySlug(getRepo(), headersOrigin(await headers()), result.slug);
  refresh();
  const address = link?.address ?? null;
  return { slug: result.slug, claimUrl: address ? address + claimPath(result.claimToken) : null };
}

/** Add a person with a platform role: a new account answers with its platform sign-in link. */
export async function platformPersonAction(_prev: PersonFormState, form: FormData): Promise<PersonFormState> {
  const result = await run(form);
  if (!result.ok) return { message: message(result) };
  refresh();
  if (!result.claimToken) return { added: true };
  return { added: true, claimUrl: headersOrigin(await headers()) + platformClaimPath(result.claimToken) };
}

/** Form post, not a link click: link scanners that open links never use the token up. */
export async function platformClaimAccountAction(form: FormData): Promise<void> {
  const token = String(form.get('token') ?? '');
  const profileId = await claimAccount(getServiceRepo(), null, token, new Date());
  if (!profileId) redirect(`${platformClaimPath(token)}?error=1`);
  await startSession(profileId);
  redirect(platformPasswordHref);
}
