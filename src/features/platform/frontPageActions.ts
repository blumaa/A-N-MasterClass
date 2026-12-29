'use server';
// Front page part of the space whose Studio is open (G48). The space comes from the host, never from the form.
import { refresh } from 'next/cache';
import type { ActionState } from '@/components/ActionForm/ActionForm';
import { actionViewer } from '@/lib/auth/actionViewer';
import { failureMessage } from '@/lib/data/commandResult';
import { getRepo } from '@/lib/data/getRepo';
import { runFrontPageCommand } from './api/ownFrontPage';
import { parseFrontPageCommand } from './frontPageForms';

export async function frontPageAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const parsed = parseFrontPageCommand(form);
  if (!parsed.ok) return { message: parsed.message };
  const result = await runFrontPageCommand(getRepo(), await actionViewer(), parsed.command);
  if (!result.ok) return { message: failureMessage(result, 'You do not have permission to change this.') };
  refresh();
  return null;
}
