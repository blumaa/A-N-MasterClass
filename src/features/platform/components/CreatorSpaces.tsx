'use client';
// Creator home (G1): own spaces with status and a way into Studio (once the space has an address),
// and a form for a new space.
import { ActionForm } from '@/components/ActionForm/ActionForm';
import { ChoiceSelect } from '@/components/fields/fields';
import { AppLink } from '@/components/ui/links';
import { Field, Input, Text } from '@/components/ui/mds';
import { studioHref } from '@/lib/routes';
import { SPACE_STATUSES } from '@/lib/data/types';
import type { SpaceLink } from '../api/addresses';
import { platformAction } from '../actions';
import { SPACE_STATUS_LABELS } from '../spaceStatus';
import styles from './Platform.module.css';

export function CreatorSpaces({ spaces }: { spaces: SpaceLink[] }) {
  if (spaces.length === 0) return <Text tone="secondary">No spaces yet. Create your first one below.</Text>;
  return (
    <ul className={styles.list}>
      {spaces.map(({ space, address }) => (
        <li key={space.id} className={styles.listItem} aria-label={space.name}>
          <span className={styles.name}>{space.name}</span>
          <ActionForm action={platformAction} done="Saved" fields={{ op: 'setOwnStatus', slug: space.slug }} submit="Save status" inline>
            <ChoiceSelect name="status" label="Status" value={space.status} options={SPACE_STATUSES} labels={SPACE_STATUS_LABELS} />
          </ActionForm>
          {address ? (
            <AppLink href={address + studioHref}>Open Studio</AppLink>
          ) : (
            <Text variant="note" tone="secondary">
              Address being set up
            </Text>
          )}
        </li>
      ))}
    </ul>
  );
}

export function NewOwnSpaceForm() {
  return (
    <ActionForm action={platformAction} done="Space created" fields={{ op: 'createOwn' }} submit="Create space">
      <div className={styles.row}>
        <Field label="Space name">
          <Input name="name" required />
        </Field>
        <Field label="Address (slug)" hint="Blank = made from the name">
          <Input name="slug" />
        </Field>
        <Field label="Your name" hint="Shown to your members">
          <Input name="ownerName" required />
        </Field>
      </div>
    </ActionForm>
  );
}
