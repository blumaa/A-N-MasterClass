'use client';
// Platform > one space (G1, G17): admins with sign-in status and a fresh link, status, web address,
// organization (G45).
import { ActionForm } from '@/components/ActionForm/ActionForm';
import { ChoiceSelect } from '@/components/fields/fields';
import { PageHeader } from '@/components/PageHeader/PageHeader';
import { AppLink } from '@/components/ui/links';
import { Badge, Stack, Text } from '@/components/ui/mds';
import { SPACE_STATUSES } from '@/lib/data/types';
import { platformPersonHref, platformSpacesHref } from '@/lib/platformPaths';
import { platformAction } from '../actions';
import { accountStatusDetail } from '../accountStatus';
import type { OrganizationOption } from '../api/organizations';
import type { PlatformSpaceDetail } from '../api/spaces';
import { SPACE_STATUS_HINTS, SPACE_STATUS_LABELS, SPACE_STATUS_TONES } from '../spaceStatus';
import { AccountStatusBadge } from './AccountStatusBadge';
import { Domains } from './Domains';
import { OpenStudio } from './OpenStudio';
import { SpaceOrganization } from './SpaceOrganization';
import { Section } from './Section';
import { SignInLinkButton } from './SignInLink';
import styles from './Platform.module.css';

function Owners({ detail }: { detail: PlatformSpaceDetail }) {
  const { space, owners, address } = detail;
  if (owners.length === 0) return <Text tone="secondary">No admin.</Text>;
  return (
    <ul className={styles.rows}>
      {owners.map((o) => (
        <li key={o.profileId} className={styles.rowItem} aria-label={o.email}>
          <Stack gap="tight">
            <Text>
              <strong>{o.displayName || o.email}</strong> · <AppLink href={platformPersonHref(o.profileId)}>{o.email}</AppLink>
            </Text>
            <div className={styles.listItem}>
              <AccountStatusBadge status={o.status} />
              <Text variant="note" tone="secondary">
                {accountStatusDetail(o.status)}
              </Text>
            </div>
          </Stack>
          {address ? <SignInLinkButton who={o.email} fields={{ op: 'ownerLink', slug: space.slug, profileId: o.profileId }} /> : null}
        </li>
      ))}
    </ul>
  );
}

export function SpaceDetail({ detail, organizations }: { detail: PlatformSpaceDetail; organizations: readonly OrganizationOption[] }) {
  const { space, address } = detail;
  return (
    <Stack gap="loose">
      <PageHeader
        title={space.name}
        crumbs={[{ label: 'Spaces', href: platformSpacesHref }]}
        badges={
          <>
            <Badge tone={SPACE_STATUS_TONES[space.status]}>{SPACE_STATUS_LABELS[space.status]}</Badge>
            {space.isTest ? <Badge>Test</Badge> : null}
          </>
        }
        actions={address ? <OpenStudio slug={space.slug} /> : null}
        description={
          address ? (
            <AppLink href={address} newTab>{address.replace(/^https?:\/\//, '')}</AppLink>
          ) : (
            'No web address yet. Connect a domain below.'
          )
        }
      />

      <Section
        title="Admins"
        description={address ? 'Copy a sign-in link when an admin has not signed in yet or forgot their password.' : 'Sign-in links work once the space has a web address.'}
      >
        <Owners detail={detail} />
      </Section>

      <Section title="Status">
        <ul className={styles.hints}>
          {SPACE_STATUSES.map((s) => (
            <li key={s}>
              <strong>{SPACE_STATUS_LABELS[s]}:</strong> {SPACE_STATUS_HINTS[s]}
            </li>
          ))}
        </ul>
        <ActionForm action={platformAction} done="Status saved" fields={{ op: 'setStatus', slug: space.slug }} submit="Save status" inline>
          <ChoiceSelect name="status" label="Status" value={space.status} options={SPACE_STATUSES} labels={SPACE_STATUS_LABELS} />
        </ActionForm>
      </Section>

      <Section title="Web address" description="The domains that open this space. The primary one is used in links.">
        <Domains slug={space.slug} domains={detail.domains} />
      </Section>

      <SpaceOrganization space={space} organizations={organizations} />
    </Stack>
  );
}
