'use client';
// Add a platform person (G1): email + role. Always ends with a sign-in link to send (a new account
// sets its password from it; an existing account can use it or its password).
import { useFormAction } from '@/components/forms/useFormAction';
import { useState } from 'react';
import { ChoiceSelect } from '@/components/fields/fields';
import { Button, Field, Icon, Input, Modal, ModalBody, ModalFooter, ModalHeader, Stack, Text } from '@/components/ui/mds';
import { PLATFORM_ROLES } from '@/lib/data/types';
import { platformLinkAction, type LinkFormState } from '../actions';
import { PLATFORM_ROLE_LABELS } from '../platformRoles';
import { LinkResult } from './SignInLink';

type AddState = { email: string; result: LinkFormState };

function AddPersonSteps({ onClose, onAnother }: { onClose: () => void; onAnother: () => void }) {
  const { state, pending, form } = useFormAction(
    async (_prev: AddState | null, form: FormData): Promise<AddState> => ({
      email: String(form.get('email') ?? ''),
      result: await platformLinkAction(null, form),
    }),
    null,
  );
  const added = state && state.result && !('message' in state.result);
  if (added)
    return (
      <>
        <ModalBody>
          <Stack gap="base">
            <Text role="status">{state.email} is added. Send them this link so they can sign in and set a password.</Text>
            <LinkResult state={state.result} />
          </Stack>
        </ModalBody>
        <ModalFooter>
          <Button variant="secondary" onClick={onAnother}>
            Add another
          </Button>
          <Button onClick={onClose}>Done</Button>
        </ModalFooter>
      </>
    );
  return (
    <form {...form} aria-label="Add person">
      <input type="hidden" name="op" value="addPerson" />
      <ModalBody>
        <Stack gap="base">
          <Field label="Email">
            <Input name="email" type="email" placeholder="name@example.com" required autoFocus defaultValue={state?.email} />
          </Field>
          <ChoiceSelect name="role" label="Role" value="creator" options={PLATFORM_ROLES} labels={PLATFORM_ROLE_LABELS} />
          <Text variant="note" tone="secondary">
            Creators make and run their own spaces. Super admins see every space and can change anything.
          </Text>
          {state ? <LinkResult state={state.result} /> : null}
        </Stack>
      </ModalBody>
      <ModalFooter>
        <Button type="button" variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" loading={pending}>
          Add person
        </Button>
      </ModalFooter>
    </form>
  );
}

export function AddPersonDialog() {
  const [open, setOpen] = useState(false);
  // New key = fresh form after "Add another" or reopening.
  const [round, setRound] = useState(0);
  const start = () => {
    setRound((r) => r + 1);
    setOpen(true);
  };
  return (
    <>
      <Button onClick={start}>
        <Icon name="plus" />
        Add person
      </Button>
      <Modal open={open} onClose={() => setOpen(false)} label="Add person">
        <ModalHeader>Add person</ModalHeader>
        <AddPersonSteps key={round} onClose={() => setOpen(false)} onAnother={() => setRound((r) => r + 1)} />
      </Modal>
    </>
  );
}
