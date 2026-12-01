'use server';
// People Server Actions. Space from Host (actionViewer), never from the form.
import { refresh } from 'next/cache';
import { headers } from 'next/headers';
import type { ActionState } from '@/components/ActionForm/ActionForm';
import type { ClaimLinkState } from '@/components/ClaimLink/ClaimLink';
import { actionViewer } from '@/lib/auth/actionViewer';
import { failureMessage } from '@/lib/data/commandResult';
import { getRepo } from '@/lib/data/getRepo';
import { claimPath } from '@/lib/routes';
import { headersOrigin } from '@/lib/tenancy/origin';
import { runPeopleCommand, type PeopleResult } from './api/people';
import { parsePeopleCommand } from './forms';

const FORBIDDEN = 'You do not have permission to manage people.';

async function run(form: FormData): Promise<{ result: PeopleResult } | { message: string }> {
  const parsed = parsePeopleCommand(form);
  if (!parsed.ok) return { message: parsed.message };
  const viewer = await actionViewer();
  if (!viewer) return { message: FORBIDDEN };
  return { result: await runPeopleCommand(getRepo(), viewer, parsed.command, new Date()) };
}

export async function peopleAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const out = await run(form);
  if ('message' in out) return { message: out.message };
  if (!out.result.ok) return { message: failureMessage(out.result, FORBIDDEN) };
  refresh();
  return null;
}

export async function addPersonAction(_prev: ClaimLinkState, form: FormData): Promise<ClaimLinkState> {
  const out = await run(form);
  if ('message' in out) return { message: out.message };
  if (!out.result.ok) return { message: failureMessage(out.result, FORBIDDEN) };
  refresh();
  if (!out.result.claimToken) return { ok: true, message: 'Added. They sign in with their existing account.' };
  // Request is on the space host already: its origin is the space origin.
  return { ok: true, message: 'Added.', claimUrl: headersOrigin(await headers()) + claimPath(out.result.claimToken) };
}
