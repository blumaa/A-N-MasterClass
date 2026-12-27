'use server';
// Spaces page in an organization's Studio (G48). The organization comes from the host, never from the form.
import { refresh } from 'next/cache';
import type { ActionState } from '@/components/ActionForm/ActionForm';
import { actionViewer } from '@/lib/auth/actionViewer';
import { failureMessage } from '@/lib/data/commandResult';
import { getRepo } from '@/lib/data/getRepo';
import { requestPlatformOrigin } from '@/lib/tenancy/requestPlatformOrigin';
import { runOwnSpaceCommand } from './api/ownSpaces';
import { parseOwnSpaceCommand } from './ownSpaceForms';

export async function ownSpaceAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const parsed = parseOwnSpaceCommand(form);
  if (!parsed.ok) return { message: parsed.message };
  const [viewer, origin] = await Promise.all([actionViewer(), requestPlatformOrigin()]);
  const result = await runOwnSpaceCommand(getRepo(), viewer, parsed.command, origin);
  if (!result.ok) return { message: failureMessage(result, 'You do not have permission to change spaces.') };
  refresh();
  return null;
}
