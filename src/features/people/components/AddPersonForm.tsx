'use client';
// Add a person with an offer. A new account gets a one-time sign-in link to send by hand (no email yet).
import { useActionState } from 'react';
import { ClaimLinkResult } from '@/components/ClaimLink/ClaimLink';
import { Button, Field, Input, Stack } from '@/components/ui/mds';
import type { Offer } from '@/lib/data/types';
import { addPersonAction } from '../actions';
import { OfferSelect } from './OfferSelect';
import styles from './People.module.css';

export function AddPersonForm({ offers }: { offers: readonly Offer[] }) {
  const [state, action, pending] = useActionState(addPersonAction, null);
  return (
    <Stack gap="base">
      <form action={action}>
        <Stack gap="base">
          <input type="hidden" name="op" value="add" />
          <div className={styles.row}>
            <Field label="Name">
              <Input name="displayName" required />
            </Field>
            <Field label="Email">
              <Input type="email" name="email" required />
            </Field>
            <Field label="Offer">
              <OfferSelect offers={offers} />
            </Field>
          </div>
          <div>
            <Button type="submit" size="sm" loading={pending}>
              Add person
            </Button>
          </div>
        </Stack>
      </form>
      <ClaimLinkResult state={state} />
    </Stack>
  );
}
