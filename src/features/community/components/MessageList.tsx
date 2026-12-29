// Chat lines (channel or DM), oldest first, with delete where the viewer may. Channel lines
// are reportable (`report`); DM lines are not.
import type { FormAction } from '@/components/ActionForm/ActionForm';
import { EmptyState } from '@/components/ui/mds';
import { formatDateTime } from '@/lib/format/date';
import type { MessageItem } from '../api/present';
import { Byline } from './Byline';
import { MentionBody } from './MentionBody';
import { MessageAttachment } from './MessageAttachment';
import { MoreMenu } from './MoreMenu';
import styles from './community.module.css';

/** report: the report action (app/: it pushes to moderators); none = no Report. */
type Props = { messages: MessageItem[]; action: FormAction; report?: FormAction };

export function MessageList({ messages, action, report }: Props) {
  if (messages.length === 0) return <EmptyState title="No messages yet" />;
  return (
    <ol aria-label="Messages" className={styles.rows}>
      {messages.map((m) => (
        <li key={m.id} className={styles.message}>
          <Byline
            author={m.author}
            when={formatDateTime(m.createdAt)}
            size="sm"
            menu={
              <MoreMenu
                label={`More for this message by ${m.author.name}`}
                items={m.canDelete ? [{ label: 'Delete', fields: { op: 'deleteMessage', messageId: m.id }, confirm: { title: 'Delete this message?' } }] : []}
                action={action}
                report={report && !m.mine ? { action: report, targetType: 'message', targetId: m.id } : undefined}
              />
            }
          />
          <div className={styles.underName}>
            {m.body ? <MentionBody body={m.body} /> : null}
            {m.attachment ? <MessageAttachment file={m.attachment} /> : null}
          </div>
        </li>
      ))}
    </ol>
  );
}
