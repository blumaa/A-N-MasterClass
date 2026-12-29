'use client';
// Studio of an organization > Email (G49): the one mailbox all its emails come from.
import { ActionForm } from '@/components/ActionForm/ActionForm';
import { ChoiceSelect } from '@/components/fields/fields';
import { Badge, Field, Input, Stack, Text } from '@/components/ui/mds';
import { AppLink } from '@/components/ui/links';
import type { OrganizationMail } from '@/lib/data/types';
import { GOOGLE_HOST } from '@/lib/email/mailServers';
import { mailboxAction } from '../mailboxActions';
import { Section } from './Section';

const PORTS = { '465': '465 (usual)', '587': '587' } as const;

export function MailboxForm({ mail }: { mail: OrganizationMail | null }) {
  return (
    <Section title="Mailbox" description="Any mailbox you already have works: Gmail, or one at your own domain. The password is stored encrypted and never shown again.">
      <Stack gap="base">
        <div>{mail ? <Badge tone="success">Connected: {mail.address}</Badge> : <Badge tone="neutral">Not connected</Badge>}</div>
        <ActionForm key={mail?.updatedAt.getTime()} action={mailboxAction} fields={{}} submit={mail ? 'Test and save' : 'Test and connect'}>
          <Field label="Email address" hint="People see it as the sender.">
            <Input type="email" name="address" defaultValue={mail?.address} autoComplete="off" required />
          </Field>
          <Field label="Password" hint={mail ? 'Blank = keep the stored one.' : 'Gmail: an app password, not your normal one.'}>
            <Input type="password" name="password" autoComplete="new-password" required={!mail} />
          </Field>
          <Field label="Mail server" hint="Your mail provider calls it the SMTP server.">
            <Input name="host" defaultValue={mail?.host ?? GOOGLE_HOST} autoComplete="off" required />
          </Field>
          <ChoiceSelect label="Port" name="port" value={`${mail?.port ?? 465}`} options={['465', '587']} labels={PORTS} />
        </ActionForm>
        <Text variant="note">
          <AppLink href="https://support.google.com/accounts/answer/185833" newTab>
            How to make a Gmail app password
          </AppLink>
        </Text>
      </Stack>
    </Section>
  );
}
