'use client';
// Join Discover Kinbaku free (G29): email only; the password comes next, signed in.
import { useFormAction } from '@/components/forms/useFormAction';
import { AppLink } from '@/components/ui/links';
import { Button, Field, Input, Stack, Text } from '@/components/ui/mds';
import { joinAction } from '../actions';

export function JoinForm({ signInHref, next }: { signInHref: string; next?: string }) {
  const { state, pending, form } = useFormAction(joinAction, null);
  return (
    <form {...form}>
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
            Join free
          </Button>
        </div>
        <Text variant="note">
          Have an account? <AppLink href={signInHref}>Sign in</AppLink>
        </Text>
      </Stack>
    </form>
  );
}
