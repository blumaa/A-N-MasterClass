'use client';
// useActionState for a <form> that keeps what was typed when the action fails.
// React resets a <form action> after every submit, error or not. Here onSubmit cancels that
// submit and dispatches the same FormData itself, so nothing resets; resetWhen(state) clears
// the fields after a success (requestFormReset, after the transition commits).
// `action` stays on the form: before hydration React keeps the browser from submitting it.
import { requestFormReset } from 'react-dom';
import { startTransition, useActionState, useRef, type FormEvent } from 'react';

type Options<S> = {
  /** Clear the fields when the action returns this state. Default: never. */
  resetWhen?: (state: S) => boolean;
  /** Runs first on submit; return false to stop it (e.g. ask to confirm first). */
  beforeSubmit?: (form: HTMLFormElement) => boolean;
};

export function useFormAction<S>(
  action: (prev: Awaited<S>, form: FormData) => Promise<S>,
  initial: Awaited<S>,
  options: Options<Awaited<S>> = {},
) {
  const ref = useRef<HTMLFormElement>(null);
  const { resetWhen, beforeSubmit } = options;
  const [state, dispatch, pending] = useActionState(async (prev: Awaited<S>, data: FormData): Promise<S> => {
    const next = await action(prev, data);
    const form = ref.current;
    if (form && resetWhen?.(next as Awaited<S>)) startTransition(() => requestFormReset(form));
    return next;
  }, initial);
  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    if (beforeSubmit && !beforeSubmit(form)) return;
    const submitter = (event.nativeEvent as SubmitEvent).submitter;
    const data = new FormData(form, submitter);
    startTransition(() => dispatch(data));
  };
  return { state, pending, form: { ref, action: dispatch, onSubmit } };
}
