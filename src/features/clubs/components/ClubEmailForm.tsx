'use client';
// Write an email to a club's members: test to yourself first, then send after a confirm.
// The text stays in the form until it really went out.
import { useRef, useState } from 'react';
import { useRunAction } from '@/components/forms/useRunAction';
import { Button, ConfirmDialog, Field, Inline, Input, Stack, Text, Textarea } from '@/components/ui/mds';
import { emailClubAction } from '../actions';
import type { EmailClubCommand } from '../api/emailClub';
import { CLUB_EMAIL_LIMITS } from '../emailLimits';

type Props = {
  clubId: string;
  /** Members who want club messages. */
  recipients: number;
  published: boolean;
  /** Email is set up on this server. */
  ready: boolean;
};

const membersLabel = (n: number): string => (n === 1 ? '1 member' : `${n} members`);

export function ClubEmailForm({ clubId, recipients, published, ready }: Props) {
  const form = useRef<HTMLFormElement>(null);
  const [asking, setAsking] = useState(false);
  const { pending, run, confirmed } = useRunAction(emailClubAction);

  if (!ready) return <Text tone="muted">No mailbox is connected yet. An admin connects one in the community&apos;s Studio, under Email.</Text>;

  const fields = (op: EmailClubCommand['op']): Record<string, string> => {
    const data = new FormData(form.current!);
    return { op, clubId, subject: String(data.get('subject')), body: String(data.get('body')) };
  };
  const filledIn = (): boolean => form.current!.reportValidity();
  const send = async () => {
    await confirmed(fields('send'));
    form.current?.reset();
  };
  const to = membersLabel(recipients);

  return (
    <form
      ref={form}
      onSubmit={(e) => {
        e.preventDefault();
        run(fields('test'));
      }}
    >
      <Stack gap="base">
        <Field label="Subject">
          <Input name="subject" required maxLength={CLUB_EMAIL_LIMITS.subject} />
        </Field>
        <Field label="Message" hint="Plain text. Web addresses become links. A button to the club is added below.">
          <Textarea name="body" required rows={8} maxLength={CLUB_EMAIL_LIMITS.body} />
        </Field>
        <Inline gap="base" wrap>
          <Button type="submit" variant="secondary" loading={pending && !asking}>
            Send a test to me
          </Button>
          <Button type="button" disabled={!published || recipients === 0 || pending} onClick={() => filledIn() && setAsking(true)}>
            {`Send to ${to}`}
          </Button>
        </Inline>
        <Text variant="note" tone="muted">
          {published ? 'Only members who want club messages get it. They can change that on the club page.' : 'Publish the club to email its members.'}
        </Text>
      </Stack>
      <ConfirmDialog
        open={asking}
        onClose={() => setAsking(false)}
        onConfirm={send}
        title={`Send to ${to}?`}
        description="It goes out right away and cannot be taken back."
        confirmLabel="Send"
        cancelLabel="Cancel"
      />
    </form>
  );
}
