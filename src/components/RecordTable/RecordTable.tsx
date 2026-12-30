'use client';
// Table that fits a phone. Wide: MDS DataTable. Narrow: every row is a block, first column = title,
// row actions beside it, other values below with their column name. CSS only, one DOM: no doubled forms.
// Headers (and so sorting) show on the wide view only.
import type { ReactNode } from 'react';
import { DataTable, VisuallyHidden, type DataColumn } from '@/components/ui/mds';
import styles from './RecordTable.module.css';

/** `header` is text: the narrow view prints it beside the value. */
export type RecordColumn<Row> = Omit<DataColumn<Row>, 'header'> & { header: string };

type Props<Row> = {
  label: string;
  rows: Row[];
  rowKey: (row: Row) => string;
  columns: RecordColumn<Row>[];
  rowActions?: (row: Row) => ReactNode;
  empty?: ReactNode;
};

export function RecordTable<Row>({ columns, rowActions, ...table }: Props<Row>) {
  return (
    <div className={styles.root}>
      <DataTable<Row>
        {...table}
        columns={columns.map((column, i) => ({
          ...column,
          cell: (row) => (
            <div className={i === 0 ? styles.title : styles.value} data-label={i === 0 ? undefined : column.header}>
              <div className={styles.content}>{column.cell(row)}</div>
            </div>
          ),
        }))}
        rowActions={rowActions && ((row) => <div className={styles.actions}>{rowActions(row)}</div>)}
        actionsHeader={<VisuallyHidden>Actions</VisuallyHidden>}
      />
    </div>
  );
}
