'use client';
// Invite staff by email. A new account gets a one-time sign-in link to send by hand (no email yet).
import { useFormAction } from '@/components/forms/useFormAction';
import { ClaimLinkResult } from '@/components/ClaimLink/ClaimLink';
import { Button, Field, Input, Select, Stack } from '@/components/ui/mds';
import { inviteStaffAction } from '../actions';
import { STAFF_ROLES } from '@/lib/auth/capabilities';
import { ROLE_LABELS } from '../roleLabels';
import styles from './Team.module.css';

export function InviteStaffForm() {
  const { state, pending, form } = useFormAction(inviteStaffAction, null, { resetWhen: (s) => s?.ok === true });
  return (
    <Stack gap="base">
      <form {...form}>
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
      <ClaimLinkResult state={state} />
    </Stack>
  );
}
