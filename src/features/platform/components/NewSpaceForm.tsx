'use client';
// Platform admin: new space with its owner (G1). Ends on what to do next: send the owner their sign-in
// link, connect a domain if the space has no web address, set it Live when ready.
import { useFormAction } from '@/components/forms/useFormAction';
import { useState } from 'react';
import { ButtonLink } from '@/components/ui/links';
import { Button, Field, Heading, Input, Select, Stack } from '@/components/ui/mds';
import { platformSpaceHref } from '@/lib/platformPaths';
import { platformLinkAction } from '../actions';
import type { OrganizationOption } from '../api/organizations';
import { OrganizationField } from './OrganizationField';
import { Section } from './Section';
import { LinkResult } from './SignInLink';
import styles from './Platform.module.css';

type Created = { slug?: string; url: string | null };

function NextSteps({ created, onAnother }: { created: Created; onAnother: () => void }) {
  const slug = created.slug ?? '';
  return (
    <Section title="Space created" description="It starts as a Draft: only the owner, staff and platform admins see it.">
      <Stack gap="base">
        <Heading level={3} variant="label">
          Next steps
        </Heading>
        <ol className={styles.steps}>
          {created.url ? null : <li>Connect a domain on the space page. The owner&apos;s sign-in link needs a web address.</li>}
          <li>Send the owner their sign-in link. They open it, set a password and land in Studio.</li>
          <li>When the site is ready, set its status to Live on the space page.</li>
        </ol>
        <LinkResult state={created} label="Owner sign-in link" />
        <div className={styles.listItem}>
          <ButtonLink href={platformSpaceHref(slug)}>Open space page</ButtonLink>
          <Button variant="secondary" onClick={onAnother}>
            Create another space
          </Button>
        </div>
      </Stack>
    </Section>
  );
}

type Props = { organizations: readonly OrganizationOption[] };

function Form({ organizations, onAnother }: Props & { onAnother: () => void }) {
  const { state, pending, form } = useFormAction(platformLinkAction, null);
  if (state && !('message' in state)) return <NextSteps created={state} onAnother={onAnother} />;
  return (
    <form {...form} aria-label="New space">
      <input type="hidden" name="op" value="create" />
      <Stack gap="loose">
        <Section title="Space">
          <OrganizationField organizations={organizations} />
          <div className={styles.row}>
            <Field label="Space name">
              <Input name="name" required />
            </Field>
            <Field label="Short name (slug)" hint="Like “alexander”: lowercase letters, digits, hyphens. Not a domain (add that on the space page). Blank = made from the name.">
              <Input name="slug" />
            </Field>
          </div>
          <Field label="Test space" hint="Test spaces are kept out of revenue reports.">
            <Select name="isTest" defaultValue="false">
              <option value="false">No, a real space</option>
              <option value="true">Yes, for testing</option>
            </Select>
          </Field>
        </Section>
        <Section title="Owner" description="Runs the space in Studio. A new email gets an account; you get a sign-in link to send them.">
          <div className={styles.row}>
            <Field label="Owner email">
              <Input type="email" name="ownerEmail" required />
            </Field>
            <Field label="Owner name" hint="Shown to members">
              <Input name="ownerName" required />
            </Field>
          </div>
        </Section>
        {state ? <LinkResult state={state} /> : null}
        <div>
          <Button type="submit" loading={pending}>
            Create space
          </Button>
        </div>
      </Stack>
    </form>
  );
}

export function NewSpaceForm({ organizations }: Props) {
  // New key = empty form for "Create another space".
  const [round, setRound] = useState(0);
  return <Form key={round} organizations={organizations} onAnother={() => setRound((r) => r + 1)} />;
}
