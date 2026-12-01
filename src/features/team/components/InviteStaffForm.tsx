'use client';
// Invite staff by email. A new account gets a one-time sign-in link to send by hand (no email yet).
import { useActionState } from 'react';
import { Button, Field, Input, Select, Stack, Text } from '@/components/ui/mds';
import { inviteStaffAction } from '../actions';
import { STAFF_ROLES } from '@/lib/auth/capabilities';
import { ROLE_LABELS } from '../roleLabels';
import styles from './Team.module.css';

export function InviteStaffForm() {
  const [state, action, pending] = useActionState(inviteStaffAction, null);
  return (
    <Stack gap="base">
      <form action={action}>
        <Stack gap="base">
          <input type="hidden" name="op" value="invite" />
          <div className={styles.row}>
            <Field label="Name">
              <Input name="displayName" required />
            </Field>
            <Field label="Email">
              <Input type="email" name="email" required />
            </Field>
            <Field label="Role">
              <Select name="role" defaultValue="assistant">
                {STAFF_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {ROLE_LABELS[r]}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
          <div>
            <Button type="submit" size="sm" loading={pending}>
              Add to team
            </Button>
          </div>
        </Stack>
      </form>
      {state && !state.ok ? (
        <Text role="alert" tone="danger" variant="note">
          {state.message}
        </Text>
      ) : null}
      {state?.ok && !state.claimUrl ? (
        <Text role="status" variant="note">
          {state.message}
        </Text>
      ) : null}
      {state?.claimUrl ? (
        <Stack gap="tight">
          <Field label="Sign-in link">
            <Input readOnly value={state.claimUrl} onFocus={(e) => e.currentTarget.select()} />
          </Field>
          <Text variant="note" tone="secondary">
            Send this link to them. It works once and expires in 10 days.
          </Text>
        </Stack>
      ) : null}
    </Stack>
  );
}
