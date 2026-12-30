'use client';
// Part of a form with a changing number of rows: "Add card" adds one, the cross removes one.
// Each row gets a number for its field names. Numbers only grow, so order stays and none repeats.
// Give it a `key` made from the saved items: it starts again from them after a save.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Button, Icon, Text } from '@/components/ui/mds';
import styles from './RowList.module.css';

type Props<T> = {
  title: string;
  /** One row, e.g. "Card": names the buttons. */
  itemLabel: string;
  items: readonly T[];
  children: (item: T | undefined, row: number) => ReactNode;
};

export function RowList<T>({ title, itemLabel, items, children }: Props<T>) {
  const [rows, setRows] = useState<{ row: number; item?: T }[]>(() => items.map((item, row) => ({ row, item })));
  const next = useRef(items.length);
  const added = useRef(false);
  const box = useRef<HTMLFieldSetElement>(null);
  const name = itemLabel.toLowerCase();

  useEffect(() => {
    if (!added.current) return;
    added.current = false;
    const all = box.current?.querySelectorAll('[data-row]');
    all?.[all.length - 1]?.querySelector<HTMLElement>(':is(input:not([type="hidden"]), textarea, select)')?.focus();
  }, [rows]);

  const add = () => {
    added.current = true;
    const row = next.current++;
    setRows((all) => [...all, { row }]);
  };
  const remove = (row: number) => {
    setRows((all) => all.filter((r) => r.row !== row));
    // Removing is a change too: the form and the dialog listen for input events.
    box.current?.dispatchEvent(new Event('input', { bubbles: true }));
  };

  return (
    <fieldset ref={box} className={styles.rows}>
      <legend>
        <Text variant="label">{title}</Text>
      </legend>
      {rows.map(({ row, item }, i) => (
        <div key={row} data-row className={styles.row}>
          <div className={styles.fields}>{children(item, row)}</div>
          <Button variant="ghost" size="sm" iconOnly aria-label={`Remove ${name} ${i + 1}`} onClick={() => remove(row)}>
            <Icon name="close" />
          </Button>
        </div>
      ))}
      <div>
        <Button variant="secondary" size="sm" onClick={add}>
          Add {name}
        </Button>
      </div>
    </fieldset>
  );
}
