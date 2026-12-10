'use client';
// Platform > one space (G1, G17): owners with sign-in status and a fresh link, status, web address.
import { ActionForm } from '@/components/ActionForm/ActionForm';
import { ChoiceSelect } from '@/components/fields/fields';
import { PageHeader } from '@/components/PageHeader/PageHeader';
import { AppLink } from '@/components/ui/links';
import { Badge, Field, Input, Select, Stack, Text } from '@/components/ui/mds';
import { SPACE_STATUSES } from '@/lib/data/types';
import { platformPersonHref, platformSpacesHref } from '@/lib/platformPaths';
import { studioHref } from '@/lib/routes';
import { platformAction } from '../actions';
import { accountStatusDetail } from '../accountStatus';
import type { PlatformSpaceDetail } from '../api/spaces';
import { SPACE_STATUS_HINTS, SPACE_STATUS_LABELS, SPACE_STATUS_TONES } from '../spaceStatus';
import { AccountStatusBadge } from './AccountStatusBadge';
import { Section } from './Section';
import { SignInLinkButton } from './SignInLink';
import styles from './Platform.module.css';

function Owners({ detail }: { detail: PlatformSpaceDetail }) {
  const { space, owners, address } = detail;
  if (owners.length === 0) return <Text tone="secondary">No owner.</Text>;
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

function Domains({ detail }: { detail: PlatformSpaceDetail }) {
  const slug = detail.space.slug;
  return (
    <Stack gap="base">
      {detail.domains.length === 0 ? (
        <Text tone="secondary">No domains attached.</Text>
      ) : (
        <ul className={styles.rows}>
          {detail.domains.map((d) => (
            <li key={d.host} className={styles.rowItem} aria-label={d.host}>
              <div className={styles.listItem}>
                <span>{d.host}</span>
                {d.isPrimary ? <Badge tone="accent">Primary</Badge> : null}
              </div>
              <div className={styles.listItem}>
                {d.isPrimary ? null : (
                  <ActionForm action={platformAction} done="Primary domain changed" fields={{ op: 'makePrimary', slug, host: d.host }} submit="Make primary" variant="ghost" inline />
                )}
                <ActionForm
                  action={platformAction}
                  done="Domain removed"
                  fields={{ op: 'removeDomain', slug, host: d.host }}
                  submit="Remove"
                  variant="ghost"
                  confirm={{
                    title: `Remove ${d.host}?`,
                    description: d.isPrimary ? 'It is the primary address. Links to it stop opening this space.' : 'Links to it stop opening this space.',
                  }}
                  inline
                />
              </div>
            </li>
          ))}
        </ul>
      )}
      <ActionForm action={platformAction} done="Domain added" fields={{ op: 'addDomain', slug }} submit="Add domain" inline>
        <Field label="Domain">
          <Input name="host" placeholder="courses.example.com" required />
        </Field>
        <Field label="Use as">
          <Select name="isPrimary" defaultValue={detail.domains.length === 0 ? 'true' : 'false'}>
            <option value="true">Primary address</option>
            <option value="false">Extra address</option>
          </Select>
        </Field>
      </ActionForm>
      <details className={styles.help}>
        <summary>How to connect a domain</summary>
        <ol>
          <li>In Vercel, open the masterclass project, then Settings, then Domains, and add the domain.</li>
          <li>Set the DNS record Vercel shows at the domain&apos;s registrar. Wait until Vercel says Valid.</li>
          <li>Add the same domain here. The first one becomes the primary address.</li>
          <li>Quick test address with no DNS: add {slug}.vercel.app in Vercel, then here.</li>
        </ol>
      </details>
    </Stack>
  );
}

export function SpaceDetail({ detail }: { detail: PlatformSpaceDetail }) {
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
        description={
          address ? (
            <>
              <AppLink href={address}>{address.replace(/^https?:\/\//, '')}</AppLink> · <AppLink href={address + studioHref}>Open Studio</AppLink>
            </>
          ) : (
            'No web address yet. Connect a domain below.'
          )
        }
      />

      <Section
        title="Owner"
        description={address ? 'Copy a sign-in link when an owner has not signed in yet or forgot their password.' : 'Sign-in links work once the space has a web address.'}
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
        <Domains detail={detail} />
      </Section>
    </Stack>
  );
}
