// The viewer's DM threads of every site (G30), newest first, unread marked, each with its site.
import { Badge, EmptyState, ListGroup } from '@/components/ui/mds';
import { LinkRow } from '@/components/ui/links';
import type { InboxItem } from '../api/dms';
import { dmHref } from '../paths';

const lastLine = (last: InboxItem['last']): string[] => (last ? [last.mine ? `You: ${last.body}` : last.body] : []);

export function DmInbox({ items }: { items: readonly InboxItem[] }) {
  if (items.length === 0) {
    return <EmptyState title="No conversations yet" description="Start one from the Members page." />;
  }
  return (
    <ListGroup aria-label="Conversations">
      {items.map((t) => (
        <LinkRow
          key={t.id}
          href={dmHref(t.id)}
          title={t.unread ? <strong>{t.other.name}</strong> : t.other.name}
          description={[t.site, ...lastLine(t.last)].join(' · ')}
          trailing={t.unread ? <Badge tone="accent">New</Badge> : undefined}
        />
      ))}
    </ListGroup>
  );
}
