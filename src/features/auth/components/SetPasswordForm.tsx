'use client';
// Set or change the password of the signed-in account (after checkout or a claim link, G4).
import { useFormAction } from '@/components/forms/useFormAction';
import { Button, Field, Input, Stack, Text } from '@/components/ui/mds';
import type { AuthFormState } from '../actions';
import { MIN_PASSWORD_LENGTH } from '../forms';
import styles from './AuthForm.module.css';

type SetPasswordAction = (prev: AuthFormState, form: FormData) => Promise<AuthFormState>;

/** action: setPasswordAction on a space, platformSetPasswordAction on the platform host. */
export function SetPasswordForm({ action: save }: { action: SetPasswordAction }) {
  const { state, pending, form } = useFormAction(save, null);
  return (
    <form {...form} className={styles.form}>
      <Stack gap="base">
        <Field label="New password" hint={`At least ${MIN_PASSWORD_LENGTH} characters.`}>
          <Input type="password" name="password" autoComplete="new-password" minLength={MIN_PASSWORD_LENGTH} required />
        </Field>
        <Field label="Repeat password">
          <Input type="password" name="confirm" autoComplete="new-password" minLength={MIN_PASSWORD_LENGTH} required />
        </Field>
        {state ? (
          <Text role="alert" tone="danger" variant="note">
            {state.message}
          </Text>
        ) : null}
        <div>
          <Button type="submit" loading={pending}>
            Save password
          </Button>
        </div>
      </Stack>
    </form>
  );
}
