'use server';
// Spaces page in an organization's Studio (G48). The organization comes from the host, never from the form.
import { refresh } from 'next/cache';
import { after } from 'next/server';
import type { ActionState } from '@/components/ActionForm/ActionForm';
import { actionViewer } from '@/lib/auth/actionViewer';
import { failureMessage } from '@/lib/data/commandResult';
import { getRepo, getServiceRepo } from '@/lib/data/getRepo';
import { sendAll } from '@/lib/email/mail';
import { platformMailer } from '@/lib/email/mailers';
import { requestPlatformOrigin } from '@/lib/tenancy/requestPlatformOrigin';
import { newSpaceMails, type NewSpace } from './api/newSpaceMail';
import { runOwnSpaceCommand } from './api/ownSpaces';
import { parseOwnSpaceCommand } from './ownSpaceForms';

function tellPlatform(origin: string, space: NewSpace): void {
  const send = platformMailer();
  if (send) after(async () => sendAll(await newSpaceMails(getServiceRepo(), origin, space), send));
}

export async function ownSpaceAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const parsed = parseOwnSpaceCommand(form);
  if (!parsed.ok) return { message: parsed.message };
  const [viewer, origin] = await Promise.all([actionViewer(), requestPlatformOrigin()]);
  const result = await runOwnSpaceCommand(getRepo(), viewer, parsed.command, origin);
  if (!result.ok) return { message: failureMessage(result, 'You do not have permission to change spaces.') };
  if (viewer && parsed.command.op === 'create') {
    const { name, slug } = parsed.command;
    tellPlatform(origin, { name, slug, organization: viewer.space.name, by: viewer.displayName ?? 'An admin' });
  }
  refresh();
  return null;
}
