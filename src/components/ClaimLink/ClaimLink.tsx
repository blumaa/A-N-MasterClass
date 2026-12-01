'use client';
// Result of an "add a person" form: error, note, or the one-time sign-in link for a new account
// (no email provider yet, so staff send the link by hand).
import { Field, Input, Stack, Text } from '@/components/ui/mds';

/** claimUrl: one-time sign-in link for a newly made account. */
export type ClaimLinkState = { message: string; ok?: true; claimUrl?: string } | null;

export function ClaimLinkResult({ state }: { state: ClaimLinkState }) {
  if (!state) return null;
  if (!state.ok)
    return (
      <Text role="alert" tone="danger" variant="note">
        {state.message}
      </Text>
    );
  return (
    <Stack gap="tight">
      <Text role="status" variant="note">
        {state.message}
      </Text>
      {state.claimUrl ? (
        <>
          <Field label="Sign-in link">
            <Input readOnly value={state.claimUrl} onFocus={(e) => e.currentTarget.select()} />
          </Field>
          <Text variant="note" tone="secondary">
            Send this link to them. It works once and expires in 10 days.
          </Text>
        </>
      ) : null}
    </Stack>
  );
}
