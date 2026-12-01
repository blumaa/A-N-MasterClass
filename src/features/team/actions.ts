'use server';
// Team Server Actions. Space from Host (actionViewer), never from the form.
import { refresh } from 'next/cache';
import { headers } from 'next/headers';
import type { ActionState } from '@/components/ActionForm/ActionForm';
import { actionViewer } from '@/lib/auth/actionViewer';
import { failureMessage } from '@/lib/data/commandResult';
import { getRepo } from '@/lib/data/getRepo';
import { claimPath } from '@/lib/routes';
import { headersOrigin } from '@/lib/tenancy/origin';
import { runTeamCommand, type TeamResult } from './api/team';
import { parseTeamCommand } from './forms';

const FORBIDDEN = 'You do not have permission to manage the team.';

/** claimUrl: one-time sign-in link for a newly made account. */
export type InviteState = { message: string; ok?: true; claimUrl?: string } | null;

async function run(form: FormData): Promise<{ result: TeamResult } | { message: string }> {
  const parsed = parseTeamCommand(form);
  if (!parsed.ok) return { message: parsed.message };
  const viewer = await actionViewer();
  if (!viewer) return { message: FORBIDDEN };
  return { result: await runTeamCommand(getRepo(), viewer, parsed.command, new Date()) };
}

export async function teamAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const out = await run(form);
  if ('message' in out) return { message: out.message };
  if (!out.result.ok) return { message: failureMessage(out.result, FORBIDDEN) };
  refresh();
  return null;
}

export async function inviteStaffAction(_prev: InviteState, form: FormData): Promise<InviteState> {
  const out = await run(form);
  if ('message' in out) return { message: out.message };
  if (!out.result.ok) return { message: failureMessage(out.result, FORBIDDEN) };
  refresh();
  if (!out.result.claimToken) return { ok: true, message: 'Added. They sign in with their existing account.' };
  // Request is on the space host already: its origin is the space origin.
  return { ok: true, message: 'Added.', claimUrl: headersOrigin(await headers()) + claimPath(out.result.claimToken) };
}
