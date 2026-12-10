'use client';
// Platform > people (G1): super admins and creators. Add by email with a role: a new email gets an
// account and a one-time platform sign-in link to copy (no email provider yet). Change or remove
// others; nobody changes their own role.
import { useActionState } from 'react';
import { ActionForm } from '@/components/ActionForm/ActionForm';
import { ChoiceSelect } from '@/components/fields/fields';
import { Badge, Button, Field, Input, Stack, Text } from '@/components/ui/mds';
import { PLATFORM_ROLES, type Profile } from '@/lib/data/types';
import { platformAction, platformPersonAction } from '../actions';
import { PLATFORM_ROLE_LABELS, platformRoleOf } from '../platformRoles';
import styles from './Platform.module.css';

function Person({ person, isYou }: { person: Profile; isYou: boolean }) {
  const role = platformRoleOf(person) ?? 'creator';
  return (
    <li className={styles.listItem} aria-label={person.email}>
      <span>{person.email}</span>
      {isYou ? (
        <>
          <Badge>{PLATFORM_ROLE_LABELS[role]}</Badge>
          <Badge>You</Badge>
        </>
      ) : (
        <>
          <ActionForm action={platformAction} done="Role saved" fields={{ op: 'setRole', email: person.email }} submit="Save role" inline>
            <ChoiceSelect name="role" label="Role" value={role} options={PLATFORM_ROLES} labels={PLATFORM_ROLE_LABELS} />
          </ActionForm>
          <ActionForm
            action={platformAction}
            fields={{ op: 'setRole', email: person.email, role: '' }}
            submit="Remove"
            variant="ghost"
            confirm={{ title: `Remove ${person.email} from the platform?`, description: 'Their account and spaces stay.' }}
            inline
          />
        </>
      )}
    </li>
  );
}

function AddPersonForm() {
  const [state, action, pending] = useActionState(platformPersonAction, null);
  return (
    <Stack gap="base">
      <form action={action} aria-label="Add person">
        <input type="hidden" name="op" value="addPerson" />
        <div className={styles.row}>
          <Field label="Email">
            <Input name="email" type="email" placeholder="name@example.com" required />
          </Field>
          <ChoiceSelect name="role" label="Role" value="creator" options={PLATFORM_ROLES} labels={PLATFORM_ROLE_LABELS} />
        </div>
        <div className={styles.actions}>
          <Button type="submit" size="sm" loading={pending}>
            Add person
          </Button>
        </div>
      </form>
      {state && 'message' in state ? (
        <Text role="alert" tone="danger" variant="note">
          {state.message}
        </Text>
      ) : null}
      {state && 'added' in state && state.claimUrl ? (
        <Stack gap="tight">
          <Field label="Sign-in link">
            <Input readOnly value={state.claimUrl} onFocus={(e) => e.currentTarget.select()} />
          </Field>
          <Text variant="note" tone="secondary">
            Send this link to them. It works once and expires in 10 days. They set a password after opening it.
          </Text>
        </Stack>
      ) : null}
      {state && 'added' in state && !state.claimUrl ? (
        <Text role="status" variant="note">
          Added. They already have an account and sign in here with their password.
        </Text>
      ) : null}
    </Stack>
  );
}

export function PlatformPeople({ people, viewerId }: { people: Profile[]; viewerId: string }) {
  return (
    <>
      <Text variant="note" tone="secondary">
        Super admins see every space and can change anything. Creators make and run their own spaces.
      </Text>
      <ul className={styles.list}>
        {people.map((p) => (
          <Person key={p.id} person={p} isYou={p.id === viewerId} />
        ))}
      </ul>
      <AddPersonForm />
    </>
  );
}
