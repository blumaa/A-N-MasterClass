// Search form of a content list: words, type, tag. Plain GET, read back with contentFilterOf.
import { Button, Field, Input, Select } from '@/components/ui/mds';
import type { ContentFilter } from '@/lib/content/search';
import styles from './LibrarySearch.module.css';

type Props<K extends string> = {
  action: string;
  /** Name of the form for screen readers. */
  label: string;
  filter: ContentFilter<K>;
  kinds: readonly K[];
  kindLabels: Record<K, string>;
  tags: string[];
};

export function LibrarySearch<K extends string>({ action, label, filter, kinds, kindLabels, tags }: Props<K>) {
  return (
    <form method="get" action={action} role="search" aria-label={label}>
      <div className={styles.filter}>
        <Field label="Search">
          <Input type="search" name="q" defaultValue={filter.query} />
        </Field>
        <Field label="Show">
          <Select name="type" defaultValue={filter.kind ?? ''}>
            <option value="">Everything</option>
            {kinds.map((k) => (
              <option key={k} value={k}>
                {kindLabels[k]}
              </option>
            ))}
          </Select>
        </Field>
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
        <Button type="submit" variant="secondary">
          Search
        </Button>
      </div>
    </form>
  );
}
