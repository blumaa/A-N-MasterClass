// Search form of a content list: words, type, tag. Plain GET, read back with contentFilterOf.
// With onFilter (client parent): filters while typing, no request, no button.
import type { ComponentProps } from 'react';
import { Button, Field, Input, Select } from '@/components/ui/mds';
import { contentFilterOf, type ContentFilter } from '@/lib/content/search';
import styles from './LibrarySearch.module.css';

type Props<K extends string> = {
  action: string;
  /** Name of the form for screen readers. */
  label: string;
  filter: ContentFilter<K>;
  /** Empty: no type to pick. */
  kinds: readonly K[];
  kindLabels: Record<K, string>;
  tags: string[];
  onFilter?: (filter: ContentFilter<K>) => void;
};

export function LibrarySearch<K extends string>({ action, label, filter, kinds, kindLabels, tags, onFilter }: Props<K>) {
  const live: ComponentProps<'form'> | undefined = onFilter && {
    onChange: (e) => onFilter(contentFilterOf(Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>, kinds)),
    onSubmit: (e) => e.preventDefault(),
  };
  return (
    <form method="get" action={action} role="search" aria-label={label} {...live}>
      <div className={styles.filter}>
        <Field label="Search">
          <Input type="search" name="q" defaultValue={filter.query} />
        </Field>
        {kinds.length > 0 ? (
          <Field label="Type">
            <Select name="type" defaultValue={filter.kind ?? ''}>
              <option value="">Any type</option>
              {kinds.map((k) => (
                <option key={k} value={k}>
                  {kindLabels[k]}
                </option>
              ))}
            </Select>
          </Field>
        ) : null}
        {tags.length > 0 ? (
          <Field label="Tag">
            <Select name="tag" defaultValue={filter.tag ?? ''}>
              <option value="">Any tag</option>
              {tags.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </Select>
          </Field>
        ) : null}
        {onFilter ? null : (
          <Button type="submit" variant="secondary">
            Search
          </Button>
        )}
      </div>
    </form>
  );
}
