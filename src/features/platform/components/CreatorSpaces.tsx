'use client';
// Creator home (G1): own spaces with status and a way into Studio (once the space has a web
// address), and the form for a new space.
import { ActionForm } from '@/components/ActionForm/ActionForm';
import { ChoiceSelect } from '@/components/fields/fields';
import { ButtonLink } from '@/components/ui/links';
import { Badge, Field, Input, Stack, Text } from '@/components/ui/mds';
import { SPACE_STATUSES } from '@/lib/data/types';
import { studioHref } from '@/lib/routes';
import { platformAction, platformCreateOwnAction } from '../actions';
import type { SpaceLink } from '../api/addresses';
import { SPACE_STATUS_HINTS, SPACE_STATUS_LABELS, SPACE_STATUS_TONES } from '../spaceStatus';
import { Section } from './Section';
import styles from './Platform.module.css';

export function CreatorSpaces({ spaces }: { spaces: SpaceLink[] }) {
  return (
    <Stack gap="base">
      {spaces.map(({ space, address }) => (
        <Section key={space.id} title={space.name} description={SPACE_STATUS_HINTS[space.status]}>
          <div className={styles.rowItem}>
            <div className={styles.listItem}>
              <Badge tone={SPACE_STATUS_TONES[space.status]}>{SPACE_STATUS_LABELS[space.status]}</Badge>
              {address ? (
                <Text variant="note">{address.replace(/^https?:\/\//, '')}</Text>
              ) : (
                <Text variant="note" tone="secondary">
                  Web address being set up by the platform team
                </Text>
              )}
            </div>
            {address ? <ButtonLink href={address + studioHref}>Open Studio</ButtonLink> : null}
          </div>
          <ActionForm action={platformAction} done="Status saved" fields={{ op: 'setOwnStatus', slug: space.slug }} submit="Save status" inline>
            <ChoiceSelect name="status" label="Status" value={space.status} options={SPACE_STATUSES} labels={SPACE_STATUS_LABELS} />
          </ActionForm>
        </Section>
      ))}
    </Stack>
  );
}

export function NewOwnSpaceForm() {
  return (
    <ActionForm action={platformCreateOwnAction} fields={{ op: 'createOwn' }} submit="Create space">
      <Section title="Space" description="It starts as a Draft: only you and your staff see it until you set it Live.">
        <div className={styles.row}>
          <Field label="Space name">
            <Input name="name" required />
          </Field>
          <Field label="Short name (slug)" hint="Like “alexander”: lowercase letters, digits, hyphens. Not a domain (add that on the space page). Blank = made from the name.">
            <Input name="slug" />
          </Field>
          <Field label="Your name" hint="Shown to your members">
            <Input name="ownerName" required />
          </Field>
        </div>
      </Section>
    </ActionForm>
  );
}
