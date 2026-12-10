'use client';
// Platform > one person (G1): sign-in status with a fresh link, role, spaces they own, remove.
// Your own page: no role change, no remove, no link (one super admin always stays).
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ActionForm } from '@/components/ActionForm/ActionForm';
import { ChoiceSelect } from '@/components/fields/fields';
import { PageHeader } from '@/components/PageHeader/PageHeader';
import { AppLink } from '@/components/ui/links';
import { Badge, Button, ConfirmDialog, Stack, Text, useToast } from '@/components/ui/mds';
import { PLATFORM_ROLES } from '@/lib/data/types';
import { platformPeopleHref, platformSpaceHref } from '@/lib/platformPaths';
import { platformAction } from '../actions';
import { accountStatusDetail } from '../accountStatus';
import type { PlatformPerson } from '../api/people';
import { PLATFORM_ROLE_LABELS } from '../platformRoles';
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
  const { profile, role, status, spaces } = person;
  const crumbs = [{ label: 'People', href: platformPeopleHref }];
  if (!role)
    return (
      <Stack gap="loose">
        <PageHeader title={profile.email} crumbs={crumbs} description="Has an account but no platform role." />
        <Section title="Add to the platform" description="Give them a role. Then copy a sign-in link for them from this page.">
          <ActionForm action={platformAction} done="Added" fields={{ op: 'setRole', email: profile.email }} submit="Add" inline>
            <ChoiceSelect name="role" label="Role" value="creator" options={PLATFORM_ROLES} labels={PLATFORM_ROLE_LABELS} />
          </ActionForm>
        </Section>
      </Stack>
    );
  return (
    <Stack gap="loose">
      <PageHeader
        title={profile.email}
        crumbs={crumbs}
        badges={
          <>
            <Badge>{PLATFORM_ROLE_LABELS[role]}</Badge>
            {isYou ? <Badge>You</Badge> : null}
          </>
        }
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

      <Section title="Role" description="Creators make and run their own spaces. Super admins see every space and can change anything.">
        {isYou ? (
          <Text tone="secondary">You cannot change your own role.</Text>
        ) : (
          <ActionForm action={platformAction} done="Role saved" fields={{ op: 'setRole', email: profile.email }} submit="Save role" inline>
            <ChoiceSelect name="role" label="Role" value={role} options={PLATFORM_ROLES} labels={PLATFORM_ROLE_LABELS} />
          </ActionForm>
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
