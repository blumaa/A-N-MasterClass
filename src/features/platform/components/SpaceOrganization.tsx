'use client';
// Platform > one space (G45): its organization; join another one, or get one of its own.
import { ActionForm } from '@/components/ActionForm/ActionForm';
import { AppLink } from '@/components/ui/links';
import { Field, Input, Text } from '@/components/ui/mds';
import type { Space } from '@/lib/data/types';
import { platformOrganizationHref } from '@/lib/platformPaths';
import { platformAction } from '../actions';
import type { OrganizationOption } from '../api/organizations';
import { OrganizationField } from './OrganizationField';
import { Section } from './Section';
import styles from './Platform.module.css';

const MOVES = 'Its programs, buyers and sales move with it. Community posts stay where they were written.';

export function SpaceOrganization({ space, organizations }: { space: Space; organizations: readonly OrganizationOption[] }) {
  const current = organizations.find((o) => o.id === space.organizationId);
  const others = organizations.filter((o) => o.id !== space.organizationId);
  return (
    <Section title="Organization" description={MOVES}>
      {current ? (
        <Text>
          Part of <AppLink href={platformOrganizationHref(current.slug)}>{current.name}</AppLink>.
        </Text>
      ) : null}
      {others.length > 0 ? (
        <ActionForm
          action={platformAction}
          fields={{ op: 'connect', space: space.slug }}
          submit="Connect"
          done="Space moved"
          inline
          confirm={{ title: `Move ${space.name}?`, description: `It leaves ${current?.name ?? 'its organization'} and joins the other front page and community. ${MOVES}`, tone: 'warning' }}
        >
          <OrganizationField organizations={others} label="Connect to" />
        </ActionForm>
      ) : null}
      <ActionForm
        action={platformAction}
        fields={{ op: 'disconnect', space: space.slug }}
        submit="Disconnect"
        done="Space has its own organization"
        confirm={{ title: `Disconnect ${space.name}?`, description: `It leaves ${current?.name ?? 'its organization'} and starts with an empty community. ${MOVES}`, tone: 'warning' }}
      >
        <div className={styles.row}>
          <Field label="New organization" hint="Its own front page and community. Members see this name.">
            <Input name="name" defaultValue={space.name} required />
          </Field>
          <Field label="Organization short name" hint="Different from every other short name.">
            <Input name="slug" defaultValue={`${space.slug}-home`} required />
          </Field>
        </div>
      </ActionForm>
    </Section>
  );
}
