'use client';
// Fresh one-time sign-in link for a platform person or a space owner (no email provider yet: the
// admin sends it by hand). Each new link cancels that person's older unused links.
import { startTransition, useActionState, useState } from 'react';
import { CopyLink } from '@/components/CopyLink/CopyLink';
import { Button, Icon, Modal, ModalBody, ModalFooter, ModalHeader, Stack, Text } from '@/components/ui/mds';
import { platformLinkAction, type LinkFormState } from '../actions';
import { formOf } from '@/lib/forms/formOf';

/** The answer of a link action: error, "no address yet", or the link to copy. */
export function LinkResult({ state, label = 'Sign-in link' }: { state: LinkFormState; label?: string }) {
  if (!state) return null;
  if ('message' in state)
    return (
      <Text role="alert" tone="danger" variant="note">
        {state.message}
      </Text>
    );
  if (!state.url)
    return (
      <Text role="alert" tone="warning">
        This space has no web address yet, so no working link can be made. Attach a domain on the space page, then copy
        the sign-in link there.
      </Text>
    );
  return (
    <Stack gap="tight">
      <CopyLink url={state.url} label={label} />
      <Text variant="note" tone="secondary">
        Older sign-in links for them stop working. After opening it they set a password.
      </Text>
    </Stack>
  );
}

/** request(fields) makes the link; dialog shows it. For a button or a menu item. */
export function useSignInLink(who: string) {
  const [state, action, pending] = useActionState(platformLinkAction, null);
  // Open once a result is in, until closed; each request opens it again.
  const [closed, setClosed] = useState(false);
  const open = state !== null && !pending && !closed;
  const request = (fields: Record<string, string>) => {
    setClosed(false);
    startTransition(() => action(formOf(fields)));
  };
  const close = () => setClosed(true);
  const dialog = (
    <Modal open={open} onClose={close} label={`Sign-in link for ${who}`}>
      <ModalHeader>Sign-in link for {who}</ModalHeader>
      <ModalBody>
        <LinkResult state={state} />
      </ModalBody>
      <ModalFooter>
        <Button onClick={close}>Done</Button>
      </ModalFooter>
    </Modal>
  );
  return { request, pending, dialog };
}

export function SignInLinkButton({ who, fields }: { who: string; fields: Record<string, string> }) {
  const { request, pending, dialog } = useSignInLink(who);
  return (
    <>
      <Button variant="secondary" size="sm" loading={pending} onClick={() => request(fields)}>
        <Icon name="link" />
        Copy sign-in link
      </Button>
      {dialog}
    </>
  );
}
