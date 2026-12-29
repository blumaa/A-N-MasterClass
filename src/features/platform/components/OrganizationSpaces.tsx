'use client';
// Studio of an organization > Spaces (G48): its spaces. Own ones: into their Studio, publish, hide.
// A space without a web address waits for the platform team before it can open.
import { ActionForm } from '@/components/ActionForm/ActionForm';
import { DialogButton } from '@/components/Dialog/DialogButton';
import { ButtonLink } from '@/components/ui/links';
import { Badge, EmptyState, Field, Input, Stack, Text } from '@/components/ui/mds';
import type { Space } from '@/lib/data/types';
import { openSpaceHref } from '@/lib/organizationPaths';
import { studioHref } from '@/lib/routes';
import type { OrganizationSpace, OrganizationSpaces as Spaces } from '../api/ownSpaces';
import { ownSpaceAction } from '../ownSpaceActions';
import { SPACE_STATUS_HINTS, SPACE_STATUS_LABELS, SPACE_STATUS_TONES } from '../spaceStatus';
import { Section } from './Section';
import styles from './Platform.module.css';

function StatusButton({ space }: { space: Space }) {
  if (space.status === 'live')
    return (
      <ActionForm
        action={ownSpaceAction}
        fields={{ op: 'setStatus', slug: space.slug, status: 'archived' }}
        submit="Hide"
        done="Hidden"
        inline
        confirm={{ title: `Hide ${space.name}?`, description: 'Visitors no longer see it and nobody can buy. People who bought keep access.', tone: 'warning' }}
      />
    );
  return (
    <ActionForm
      action={ownSpaceAction}
      fields={{ op: 'setStatus', slug: space.slug, status: 'live' }}
      submit={space.status === 'draft' ? 'Publish' : 'Show again'}
      done="Open to everyone"
      inline
    />
  );
}

function SpaceCard({ entry: { space, address, own } }: { entry: OrganizationSpace }) {
  return (
    <Section title={space.name} description={SPACE_STATUS_HINTS[space.status]}>
      <div className={styles.rowItem}>
        <div className={styles.listItem}>
          <Badge tone={SPACE_STATUS_TONES[space.status]}>{SPACE_STATUS_LABELS[space.status]}</Badge>
          <Text variant="note" tone={address ? undefined : 'secondary'}>
            {address ? new URL(address).host : 'Web address being set up. You can publish once it is there.'}
          </Text>
        </div>
        {own && address ? (
          <div className={styles.listItem}>
            <ButtonLink href={openSpaceHref(space.slug, studioHref)} newTab>
              Open Studio
            </ButtonLink>
            <StatusButton space={space} />
          </div>
        ) : null}
      </div>
    </Section>
  );
}

export function NewSpace() {
  return (
    <DialogButton label="New space">
      <ActionForm action={ownSpaceAction} fields={{ op: 'create' }} submit="Create space" done="Space created">
        <Text tone="secondary">You run it. It starts as a draft: only you and the people you invite see it until you publish it.</Text>
        <Field label="Space name">
          <Input name="name" required />
        </Field>
        <Field label="Short name" hint="For its web address: lowercase letters, digits, hyphens. Blank = made from the name.">
          <Input name="slug" />
        </Field>
      </ActionForm>
    </DialogButton>
  );
}

export function OrganizationSpaces({ spaces, canCreate }: Spaces) {
  return (
    <Stack gap="base">
      {spaces.length === 0 ? <EmptyState title="No spaces yet" description="A space is one teacher's own site: programs, coaching, clubs and sales." /> : null}
      {spaces.map((entry) => (
        <SpaceCard key={entry.space.id} entry={entry} />
      ))}
      {canCreate ? null : <Text tone="secondary">Add spaces in the platform admin area.</Text>}
    </Stack>
  );
}
