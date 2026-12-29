'use client';
// Platform > one organization > Closing (G50): close it, see what is left to do, take a copy, delete it.
import type { ComponentProps } from 'react';
import { ActionForm } from '@/components/ActionForm/ActionForm';
import { ButtonLink } from '@/components/ui/links';
import { Field, Input, Stack, Text } from '@/components/ui/mds';
import { formatDate } from '@/lib/format/date';
import { platformOrganizationCopyHref } from '@/lib/platformPaths';
import type { ClosingState } from '../api/closing';
import { Section } from './Section';

export type ClosingAction = ComponentProps<typeof ActionForm>['action'];

const WHAT_HAPPENS = [
  'At once: front page, sign-up and checkout stop. Every subscription and payment plan stops.',
  'For 90 days: members keep what they have. They get one email with the end date.',
  'After that: nothing opens. Then you can delete it. It cannot be reopened.',
];

const Confirm = ({ slug }: { slug: string }) => (
  <Field label={`Type ${slug} to confirm`}>
    <Input name="confirm" autoComplete="off" required />
  </Field>
);

const count = (n: number, one: string, many: string) => (n === 1 ? `1 ${one}` : `${n} ${many}`);

type Props = { slug: string; closing: ClosingState | null; mailbox: boolean; action: ClosingAction };

function Left({ slug, closing: { left, ended }, mailbox, action }: Omit<Props, 'closing'> & { closing: ClosingState }) {
  const untold = ended ? 0 : left.untold;
  if (left.running === 0 && untold === 0) return <Text>{ended ? 'Every subscription is stopped.' : 'Every subscription is stopped. Every member got the email.'}</Text>;
  return (
    <Stack>
      {left.running > 0 ? <Text>{count(left.running, 'subscription still charges a member.', 'subscriptions still charge members.')}</Text> : null}
      {untold > 0 ? (
        <Text>
          {count(untold, 'member has not got the email yet.', 'members have not got the email yet.')}
          {mailbox ? '' : ' There is no mailbox to send it from.'}
        </Text>
      ) : null}
      <Text variant="note">Tried again every day by itself.</Text>
      <ActionForm action={action} fields={{ op: 'continueClosing', slug }} submit="Try again now" done="Tried again" variant="secondary" inline />
    </Stack>
  );
}

export function ClosingSection({ slug, closing, mailbox, action }: Props) {
  return (
    <>
      <Section title="Copy" description="One file for the client: content, files, members and sales. Private messages are never in it. A big organization takes a few minutes.">
        <div>
          <ButtonLink href={platformOrganizationCopyHref(slug)} download>
            Download copy
          </ButtonLink>
        </div>
      </Section>
      {closing ? (
        <Section title="Closed" description={`Closed on ${formatDate(closing.closedAt)}. ${closing.ended ? 'Member access ended on' : 'Members keep access until'} ${formatDate(closing.accessUntil)}.`}>
          <Left slug={slug} closing={closing} mailbox={mailbox} action={action} />
          {closing.ended ? (
            <ActionForm action={action} fields={{ op: 'deleteOrganization', slug }} submit="Delete for good" variant="danger">
              <Text>Its spaces, programs, members and sales are deleted. Logins stay. This cannot be undone. Download the copy first.</Text>
              <Confirm slug={slug} />
            </ActionForm>
          ) : null}
        </Section>
      ) : (
        <Section title="Close this organization" description="When a client leaves.">
          <Stack>
            {WHAT_HAPPENS.map((line) => (
              <Text key={line}>{line}</Text>
            ))}
            {mailbox ? null : <Text>There is no mailbox: members get no email until one is connected.</Text>}
          </Stack>
          <ActionForm action={action} fields={{ op: 'closeOrganization', slug }} submit="Close organization" done="Organization closed" variant="danger">
            <Confirm slug={slug} />
          </ActionForm>
        </Section>
      )}
    </>
  );
}
