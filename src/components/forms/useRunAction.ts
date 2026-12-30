'use client';
// Runs a Server Action from a menu, picker or dialog instead of a <form>. In a transition, so a
// redirect the action throws reaches Next.
import { useTransition } from 'react';
import type { ActionState, FormAction } from '@/components/ActionForm/ActionForm';
import { useToast } from '@/components/ui/mds';
import { formOf } from '@/lib/forms/formOf';

export function useRunAction(action: FormAction) {
  const [pending, start] = useTransition();
  const { toast } = useToast();
  const settled = (fields: Record<string, string>) =>
    new Promise<ActionState | undefined>((resolve, reject) =>
      start(async () => {
        let result: ActionState;
        try {
          result = await action(null, formOf(fields));
        } catch (error) {
          // A redirect or a crash: Next takes over, so no success note.
          resolve(undefined);
          throw error;
        }
        if (result && !result.ok) reject(new Error(result.message));
        else resolve(result);
      }),
    );
  /** Rejects with the message when the action refuses (ConfirmDialog shows it). `done`: toast when the
   *  action succeeds without a message. */
  const confirmed = async (fields: Record<string, string>, done?: string): Promise<void> => {
    const result = await settled(fields);
    const note = result === null ? done : result?.message;
    if (note) toast({ title: note, tone: 'success' });
  };
  /** Refusals show as a toast. */
  const run = (fields: Record<string, string>, done?: string): void => {
    confirmed(fields, done).catch((error: Error) => toast({ title: error.message, tone: 'danger' }));
  };
  return { pending, run, confirmed };
}
