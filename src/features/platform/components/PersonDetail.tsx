'use client';
// Platform > one person (G1): sign-in status with a fresh link, spaces they own, remove.
// Your own page: no remove, no link (one platform admin always stays).
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ActionForm } from '@/components/ActionForm/ActionForm';
import { PageHeader } from '@/components/PageHeader/PageHeader';
import { AppLink } from '@/components/ui/links';
import { Badge, Button, ConfirmDialog, Stack, Text, useToast } from '@/components/ui/mds';
import { platformPeopleHref, platformSpaceHref } from '@/lib/platformPaths';
import { platformAction } from '../actions';
import { accountStatusDetail } from '../accountStatus';
import type { PlatformPerson } from '../api/people';
import { SPACE_STATUS_LABELS } from '../spaceStatus';
import { AccountStatusBadge } from './AccountStatusBadge';
import { removeFromPlatform } from './PeopleTable';
import { Section } from './Section';
import { SignInLinkButton } from './SignInLink';
import styles from './Platform.module.css';

function RemoveButton({ email }: { email: string }) {
  const router = useRouter();
  const { toast } = useToast();
  const [asking, setAsking] = useState(false);
  return (
    <>
      <Button variant="danger" onClick={() => setAsking(true)}>
        Remove from platform
      </Button>
      <ConfirmDialog
        open={asking}
        onClose={() => setAsking(false)}
        onConfirm={async () => {
          await removeFromPlatform(email);
          toast({ title: 'Removed', tone: 'success' });
          router.push(platformPeopleHref);
        }}
        title={`Remove ${email} from the platform?`}
        description="They lose platform access. Their account and the spaces they own stay."
        confirmLabel="Remove"
        cancelLabel="Cancel"
        tone="danger"
      />
    </>
  );
}

export function PersonDetail({ person, isYou }: { person: PlatformPerson; isYou: boolean }) {
  const { profile, status, spaces } = person;
  const crumbs = [{ label: 'People', href: platformPeopleHref }];
  if (!profile.isPlatformAdmin)
    return (
      <Stack gap="loose">
        <PageHeader title={profile.email} crumbs={crumbs} description="Has an account but is not a platform admin." />
        <Section title="Add to the platform" description="They will see every space and can change anything. Then copy a sign-in link for them from this page.">
          <ActionForm action={platformAction} done="Added" fields={{ op: 'setAdmin', email: profile.email, on: 'true' }} submit="Add" inline />
        </Section>
      </Stack>
    );
  return (
    <Stack gap="loose">
      <PageHeader
        title={profile.email}
        crumbs={crumbs}
        badges={isYou ? <Badge>You</Badge> : undefined}
      />

      <Section title="Sign-in">
        <div className={styles.listItem}>
          <AccountStatusBadge status={status} />
          <Text>{accountStatusDetail(status)}</Text>
        </div>
        {isYou ? null : (
          <div>
            <SignInLinkButton who={profile.email} fields={{ op: 'personLink', profileId: profile.id }} />
          </div>
        )}
      </Section>

      <Section title="Spaces they own">
        {spaces.length === 0 ? (
          <Text tone="secondary">None yet.</Text>
        ) : (
          <ul className={styles.list}>
            {spaces.map((s) => (
              <li key={s.id} className={styles.listItem}>
                <AppLink href={platformSpaceHref(s.slug)}>{s.name}</AppLink>
                <Badge>{SPACE_STATUS_LABELS[s.status]}</Badge>
              </li>
            ))}
          </ul>
        )}
      </Section>

      {isYou ? null : (
        <Section title="Remove" description="They lose platform access. Their account and the spaces they own stay.">
          <div>
            <RemoveButton email={profile.email} />
          </div>
        </Section>
      )}
    </Stack>
  );
}
