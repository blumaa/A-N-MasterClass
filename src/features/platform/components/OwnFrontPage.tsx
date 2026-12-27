'use client';
// Studio of a space > Front page (G48): how the space shows on the front page it shares with others.
import { ActionForm } from '@/components/ActionForm/ActionForm';
import { Badge, EmptyState, Field, Stack, Text, Textarea } from '@/components/ui/mds';
import { PRODUCT_KIND_LABELS } from '@/lib/labels';
import type { OwnFrontPage as Data } from '../api/ownFrontPage';
import { frontPageAction } from '../frontPageActions';
import { FRONT_PAGE_TEXT_MAX } from '../frontPageForms';
import styles from './Platform.module.css';
import { Section } from './Section';

export function OwnFrontPage({ text, products }: Data) {
  return (
    <Stack gap="base">
      <Section title="Your text" description="Shown under the name of your space.">
        <ActionForm key={text} action={frontPageAction} fields={{ op: 'setText' }} submit="Save text" done="Saved">
          <Field label="Text" hint={`Up to ${FRONT_PAGE_TEXT_MAX} characters. Blank = no text.`}>
            <Textarea name="text" rows={3} maxLength={FRONT_PAGE_TEXT_MAX} defaultValue={text ?? ''} />
          </Field>
        </ActionForm>
      </Section>
      <Section title="What people see there" description="Published programs, coaching and clubs. Programs and coaching also need a published offer. A hidden one stays on your own space page.">
        {products.length === 0 ? (
          <EmptyState title="Nothing published yet" description="Publish a program, coaching or club first." />
        ) : (
          <ul className={styles.rows}>
            {products.map((p) => (
              <li key={p.id} className={styles.rowItem}>
                <div className={styles.listItem}>
                  <Text>{p.title}</Text>
                  <Text variant="note" tone="secondary">
                    {PRODUCT_KIND_LABELS[p.kind]}
                  </Text>
                  {p.onFrontPage ? null : <Badge tone="neutral">Hidden there</Badge>}
                </div>
                <ActionForm
                  action={frontPageAction}
                  fields={{ op: 'setProduct', productId: p.id, on: String(!p.onFrontPage) }}
                  submit={p.onFrontPage ? 'Hide' : 'Show'}
                  done={p.onFrontPage ? 'Hidden on the front page' : 'Shown on the front page'}
                  inline
                />
              </li>
            ))}
          </ul>
        )}
      </Section>
    </Stack>
  );
}
