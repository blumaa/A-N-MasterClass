'use client';
// Pick from the library: narrow by typing, one Add button per item. Adding places the item, never copies it.
// Nothing to pick: shows nothing.
import { useState } from 'react';
import { Field, Input, Stack, Text } from '@/components/ui/mds';
import { CommandForm } from './CommandForm';
import styles from './Curriculum.module.css';

export type PickerItem = { id: string; title: string; note?: string };

type Props = {
  /** Label of the search field, e.g. "Or pick a step from your library". */
  label: string;
  items: PickerItem[];
  /** Command fields without the picked id. */
  fields: Record<string, string>;
  /** Field name of the picked id. */
  idName: string;
};

const SHOWN = 20;

export function LibraryPicker({ label, items, fields, idName }: Props) {
  const [query, setQuery] = useState('');
  if (items.length === 0) return null;
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const found = items.filter((i) => {
    const text = `${i.title} ${i.note ?? ''}`.toLowerCase();
    return words.every((w) => text.includes(w));
  });
  return (
    <Stack gap="tight">
      <Field label={label}>
        <Input type="search" placeholder="Search" value={query} onChange={(e) => setQuery(e.target.value)} autoComplete="off" />
      </Field>
      <ul className={styles.steps}>
        {found.slice(0, SHOWN).map((i) => (
          <li key={i.id} className={styles.step}>
            <div className={styles.name}>
              <Text>{i.title}</Text>
              {i.note ? (
                <Text tone="muted" variant="note">
                  {i.note}
                </Text>
              ) : null}
            </div>
            <CommandForm inline icon="plus" fields={{ ...fields, [idName]: i.id }} submit={`Add ${i.title}`} done="Added" />
          </li>
        ))}
      </ul>
      <Text tone="muted" variant="note" role="status">
        {found.length === 0 ? 'No match.' : found.length > SHOWN ? `Showing ${SHOWN} of ${found.length}. Type to narrow.` : ''}
      </Text>
    </Stack>
  );
}
