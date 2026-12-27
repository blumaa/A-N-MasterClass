'use client';
// One email field; the rest happens by email (join, forgot password). After sending, the answer
// takes the place of the form.
import type { ReactNode } from 'react';
import { useFormAction } from '@/components/forms/useFormAction';
import { AppLink } from '@/components/ui/links';
import { Button, Field, Heading, Input, Stack, Text } from '@/components/ui/mds';
import type { EmailFormState } from '../emailActions';
import styles from './AuthForm.module.css';

type Props = {
  action: (prev: EmailFormState, form: FormData) => Promise<EmailFormState>;
  submit: string;
  /** Page to open once signed in (checked again on the server). */
  next?: string;
  /** Sample data only: where the sent email can be read. */
  mailHref?: string;
  /** Under the button. */
  children?: ReactNode;
};

export function EmailForm({ action, submit, next, mailHref, children }: Props) {
  const { state, pending, form } = useFormAction(action, null);
  if (state && 'sent' in state) {
    return (
      <Stack gap="base" role="status">
        <Heading level={2} variant="subtitle">
          Check your email
        </Heading>
        <Text>{state.sent}</Text>
        <Text variant="note">Nothing after a few minutes? Look in your spam folder.</Text>
        {mailHref ? <AppLink href={mailHref}>Read it here (sample data)</AppLink> : null}
      </Stack>
    );
  }
  return (
    <form {...form} className={styles.form}>
      {next ? <input type="hidden" name="next" value={next} /> : null}
      <Stack gap="base">
        <Field label="Email">
          <Input type="email" name="email" autoComplete="email" required />
        </Field>
        {state ? (
          <Text role="alert" tone="danger" variant="note">
            {state.message}
          </Text>
        ) : null}
        <div>
          <Button type="submit" loading={pending}>
            {submit}
          </Button>
        </div>
        {children}
      </Stack>
    </form>
  );
}
