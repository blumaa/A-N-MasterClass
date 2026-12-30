'use client';
// Form bound to one Server Action. Hidden fields carry ids; children are the inputs.
// Deterministic: no optimistic UI, the page refreshes from the server after the action.
// Errors show inline beside the inputs; success shows as a toast (returned message, else `done`).
// `confirm` asks first in the MDS ConfirmDialog (never window.confirm): it stays busy until the action
// settles and shows a failure inside the dialog.
// A stacked form says "Not saved yet" while it holds changes (in a dialog, the dialog guards them).
// Typed input stays when the action fails; it clears after a success.
import { useRef, useState, type ReactNode } from 'react';
import { useDialogClose, useInDialog } from '@/components/Dialog/dialogClose';
import { useFormAction } from '@/components/forms/useFormAction';
import { useLeaveWarning } from '@/components/forms/useLeaveWarning';
import { Button, ConfirmDialog, Icon, Text, useToast } from '@/components/ui/mds';
import styles from './ActionForm.module.css';

/** A message is an error unless ok (then a success note). */
export type ActionState = { message: string; ok?: true } | null;
export type FormAction = (prev: ActionState, form: FormData) => Promise<ActionState>;

/** Question asked before the action runs. Tone defaults to danger; cancelLabel to "Cancel"
 *  (name it when the action itself is a cancel, e.g. "Keep session"). */
export type Confirm = { title: string; description?: string; tone?: 'danger' | 'warning'; cancelLabel?: string };
type Settle = { resolve: () => void; reject: (error: Error) => void };

export type ActionFormProps = {
  action: FormAction;
  fields: Record<string, string>;
  submit: string;
  children?: ReactNode;
  confirm?: Confirm;
  /** Default: primary for a stacked form with inputs (an edit form's save), else secondary.
   *  danger = the one destructive action of a page; removing a row in a list uses ghost. */
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  inline?: boolean;
  /** Icon name (see Icons): shows an icon-only button; `submit` becomes its accessible name. */
  icon?: string;
  /** Toast shown when the action succeeds without a message. Omit for self-evident actions. */
  done?: string;
  /** Runs after a success. A form in a Dialog closes it by itself. */
  onDone?: () => void;
};

export function ActionForm({ action, fields, submit, children, confirm, variant, inline = false, icon, done, onDone }: ActionFormProps) {
  const { toast } = useToast();
  const closeDialog = useDialogClose();
  const guards = !useInDialog() && !inline && children !== undefined;
  const [changed, setChanged] = useState(false);
  useLeaveWarning(guards && changed);
  const [asking, setAsking] = useState(false);
  // Set while a confirmed submit runs: lets that submit through and tells the dialog how it ended.
  const settle = useRef<Settle | null>(null);
  const succeeded = (next: ActionState) => next === null || next.ok === true;
  const { state, pending, form } = useFormAction(async (prev: ActionState, data: FormData) => {
    const pendingSettle = settle.current;
    settle.current = null;
    let next: ActionState;
    try {
      next = await action(prev, data);
    } catch (error) {
      // Redirects throw too; the dialog closes and the throw goes on to Next.
      pendingSettle?.resolve();
      throw error;
    }
    const success = next === null ? done : next.ok ? next.message : undefined;
    if (success) toast({ title: success, tone: 'success' });
    if (next && !next.ok) pendingSettle?.reject(new Error(next.message));
    else pendingSettle?.resolve();
    if (succeeded(next)) {
      setChanged(false);
      onDone?.();
      closeDialog();
    }
    return next;
  }, null, {
    resetWhen: succeeded,
    beforeSubmit: () => {
      if (!confirm || settle.current) return true;
      setAsking(true);
      return false;
    },
  });
  const runConfirmed = () =>
    new Promise<void>((resolve, reject) => {
      settle.current = { resolve, reject };
      form.ref.current?.requestSubmit();
    });
  return (
    <form
      {...form}
      className={inline ? styles.inline : styles.stacked}
      onInput={() => setChanged(true)}
      onReset={() => setChanged(false)}
    >
      {Object.entries(fields).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      {children}
      <div className={styles.submit}>
        {icon ? (
          <Button type="submit" variant={variant ?? 'ghost'} size="sm" loading={pending} iconOnly aria-label={submit}>
            <Icon name={icon} />
          </Button>
        ) : (
          <Button type="submit" variant={variant ?? (children && !inline ? 'primary' : 'secondary')} size="sm" loading={pending}>
            {submit}
          </Button>
        )}
        {guards && changed ? (
          <Text variant="note" tone="secondary">
            Not saved yet
          </Text>
        ) : null}
      </div>
      {state && !state.ok ? (
        <Text role="alert" tone="danger" variant="note">
          {state.message}
        </Text>
      ) : null}
      {confirm ? (
        <ConfirmDialog
          open={asking}
          onClose={() => setAsking(false)}
          onConfirm={runConfirmed}
          title={confirm.title}
          description={confirm.description}
          confirmLabel={submit}
          cancelLabel={confirm.cancelLabel ?? 'Cancel'}
          tone={confirm.tone ?? 'danger'}
        />
      ) : null}
    </form>
  );
}
