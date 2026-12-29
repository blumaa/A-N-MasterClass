'use server';
// Email page in an organization's Studio (G49). The organization comes from the host, never from the form.
import { refresh } from 'next/cache';
import type { ActionState } from '@/components/ActionForm/ActionForm';
import { actionViewer } from '@/lib/auth/actionViewer';
import { failureMessage } from '@/lib/data/commandResult';
import { getRepo, getServiceRepo } from '@/lib/data/getRepo';
import { tryMailbox } from '@/lib/email/mailers';
import { saveMailbox } from './api/mailbox';
import { parseMailbox } from './mailboxForms';

export async function mailboxAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const input = parseMailbox(form);
  if (!input.ok) return { message: input.message };
  const storedPassword = (id: string) => getServiceRepo().organizationMailPassword(id);
  const result = await saveMailbox({ repo: getRepo(), storedPassword, tryOut: tryMailbox }, await actionViewer(), input.value);
  if (!result.ok) return { message: failureMessage(result, 'You do not have permission to change the mailbox.') };
  refresh();
  return { message: 'Connected. We sent you a test email.', ok: true };
}
