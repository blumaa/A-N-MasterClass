'use client';
// Platform > New organization (G45). Next comes its page, where its first space is added.
import { ActionForm } from '@/components/ActionForm/ActionForm';
import { Field, Input } from '@/components/ui/mds';
import { newOrganizationAction } from '../actions';
import { Section } from './Section';
import styles from './Platform.module.css';

export function NewOrganizationForm() {
  return (
    <Section title="Organization" description="A client with their own front page, community and members. Add their first space and admin next.">
      <ActionForm action={newOrganizationAction} fields={{ op: 'createOrganization' }} submit="Create organization">
        <div className={styles.row}>
          <Field label="Organization name" hint="Members see it.">
            <Input name="name" required />
          </Field>
          <Field label="Short name" hint="Lowercase letters, digits, hyphens. Blank = made from the name.">
            <Input name="slug" />
          </Field>
        </div>
      </ActionForm>
    </Section>
  );
}
