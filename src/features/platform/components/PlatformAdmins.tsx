'use client';
// Platform > admins: who can run the platform; add by email (existing account), remove others (G1).
import { ActionForm } from '@/components/ActionForm/ActionForm';
import { Badge, Field, Input, Text } from '@/components/ui/mds';
import type { Profile } from '@/lib/data/types';
import { platformAction } from '../actions';
import styles from './Platform.module.css';

export function PlatformAdmins({ admins, viewerId }: { admins: Profile[]; viewerId: string }) {
  return (
    <>
      <Text variant="note" tone="secondary">
        Platform admins see every space and can change anything. The person needs an account first (they sign up on any site).
      </Text>
      <ul className={styles.list}>
        {admins.map((a) => (
          <li key={a.id} className={styles.listItem} aria-label={a.email}>
            <span>{a.email}</span>
            {a.id === viewerId ? (
              <Badge>You</Badge>
            ) : (
              <ActionForm
                action={platformAction}
                fields={{ op: 'removeAdmin', email: a.email }}
                submit="Remove"
                variant="ghost"
                confirm={{ title: `Remove ${a.email} as platform admin?` }}
                inline
              />
            )}
          </li>
        ))}
      </ul>
      <ActionForm action={platformAction} done="Admin added" fields={{ op: 'addAdmin' }} submit="Add admin" inline>
        <Field label="Email">
          <Input name="email" type="email" placeholder="name@example.com" required />
        </Field>
      </ActionForm>
    </>
  );
}
