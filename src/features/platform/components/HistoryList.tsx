// Studio > History (G47): one row per recorded change, newest first.
import { Badge, EmptyState, Text } from '@/components/ui/mds';
import type { ChangeLogEntry } from '@/lib/data/types';
import { formatDateTime } from '@/lib/format/date';
import { changeText } from '../historyLabels';
import styles from './Platform.module.css';

export function HistoryList({ entries }: { entries: readonly ChangeLogEntry[] }) {
  if (entries.length === 0) return <EmptyState title="No changes yet" />;
  return (
    <ul className={styles.rows}>
      {entries.map((entry) => {
        const { title, details } = changeText(entry);
        return (
          <li key={entry.id} className={styles.rowItem}>
            <div className={styles.list}>
              <Text>{title}</Text>
              {details.map((d) => (
                <Text key={d} variant="note" tone="secondary">
                  {d}
                </Text>
              ))}
            </div>
            <div className={styles.listItem}>
              {entry.byPlatform ? <Badge tone="neutral">Platform owner</Badge> : null}
              <Text variant="note" tone="secondary">
                <time dateTime={entry.createdAt.toISOString()}>{formatDateTime(entry.createdAt)} UTC</time>
              </Text>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
