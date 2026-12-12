'use client';
// Email + password sign-in. Errors come back from the Server Action; success redirects.
import { useFormAction } from '@/components/forms/useFormAction';
import { AppLink } from '@/components/ui/links';
import { Button, Field, Input, Stack, Text } from '@/components/ui/mds';
import { signInAction, type AuthFormState } from '../actions';
import styles from './AuthForm.module.css';

type Props = {
  action?: (prev: AuthFormState, form: FormData) => Promise<AuthFormState>;
  /** Where "Forgot password?" goes; no link when absent. */
  forgotHref?: string;
  /** Page to return to after signing in (checked again on the server). */
  next?: string;
};

/** action: the sign-in Server Action; defaults to the space sign-in (lands on the library). */
export function SignInForm({ action: signIn = signInAction, forgotHref, next }: Props) {
  const { state, pending, form } = useFormAction(signIn, null);
  return (
    <form {...form} className={styles.form}>
      {next ? <input type="hidden" name="next" value={next} /> : null}
      <Stack gap="base">
        <Field label="Email">
          <Input type="email" name="email" autoComplete="email" required />
        </Field>
        <Field label="Password">
          <Input type="password" name="password" autoComplete="current-password" required />
        </Field>
        {state ? (
          <Text role="alert" tone="danger" variant="note">
            {state.message}
          </Text>
        ) : null}
        <div className={styles.actions}>
          <Button type="submit" loading={pending}>
            Sign in
          </Button>
          {forgotHref ? <AppLink href={forgotHref}>Forgot password?</AppLink> : null}
        </div>
      </Stack>
    </form>
  );
}
