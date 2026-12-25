// Comments on a post or a lesson step: top-level comments, one reply level (Kajabi), composer.
// Reply boxes stay hidden until Reply is clicked.
import type { ReactNode } from 'react';
import type { FormAction } from '@/components/ActionForm/ActionForm';
import { Badge, Heading, Stack, Text } from '@/components/ui/mds';
import { formatDate } from '@/lib/format/date';
import type { MentionOption } from '@/lib/mentions/markup';
import type { CommentItem, CommentNode } from '../api/present';
import { Byline } from './Byline';
import { Composer } from './Composer';
import { ReplyBox } from './ReplyBox';
import { MentionBody } from './MentionBody';
import { MoreMenu, type MoreItem } from './MoreMenu';
import { ReactionBar } from './ReactionBar';
import styles from './community.module.css';

type Props = {
  action: FormAction;
  target: { type: 'post' | 'step'; id: string };
  comments: readonly CommentNode[];
  members: readonly MentionOption[];
  canComment: boolean;
  /** Locked or unpublished post: no new comments (postOpen). */
  closed?: boolean;
  moderate: boolean;
  /** Report action (app/: it pushes to moderators). None: no Report. */
  report?: FormAction;
};

/** Words on screen: a post gets replies, a lesson gets comments. */
const WORDS = {
  post: { one: 'reply', many: 'Replies', submit: 'Reply', signIn: 'Sign in to reply.' },
  step: { one: 'comment', many: 'Comments', submit: 'Comment', signIn: 'Sign in to comment.' },
} as const;

type ItemProps = Omit<Props, 'comments' | 'target'> & { comment: CommentItem; target: Props['target']; reply?: ReactNode };

function Comment({ comment, action, moderate, canComment, target, report, reply }: ItemProps) {
  const id = { commentId: comment.id };
  const { one } = WORDS[target.type];
  const items: MoreItem[] = [];
  if (moderate) items.push({ label: comment.hidden ? 'Unhide' : 'Hide', fields: { op: 'hideComment', ...id, hidden: String(!comment.hidden) } });
  if (comment.canDelete) items.push({ label: 'Delete', fields: { op: 'deleteComment', ...id }, confirm: { title: `Delete this ${one}?` } });
  // Only replies to posts are reportable (lesson comments have no channel).
  const reportable = report && target.type === 'post' && canComment && !comment.mine;
  return (
    <Stack gap="tight">
      <Byline
        author={comment.author}
        when={formatDate(comment.createdAt)}
        size="sm"
        badges={comment.hidden ? <Badge tone="warning">Hidden</Badge> : null}
        menu={
          <MoreMenu
            label={`More for this ${one} by ${comment.author.name}`}
            items={items}
            action={action}
            report={reportable ? { action: report, targetType: 'comment', targetId: comment.id } : undefined}
          />
        }
      />
      <div className={styles.underName}>
        <Stack gap="tight">
          <MentionBody body={comment.body} />
          <div className={styles.reactions}>
            <ReactionBar action={action} targetType="comment" targetId={comment.id} reactions={comment.reactions} enabled={canComment} />
            {reply}
          </div>
        </Stack>
      </div>
    </Stack>
  );
}

export function CommentThread(props: Props) {
  const { action, target, comments, members, canComment, closed = false } = props;
  const write = canComment && !closed;
  const words = WORDS[target.type];
  const fields = { op: 'createComment', targetType: target.type, targetId: target.id };
  return (
    <Stack gap="loose" as="section" aria-label={words.many}>
      <Heading level={2}>{words.many}</Heading>
      {comments.length === 0 ? <Text tone="muted">{`No ${words.many.toLowerCase()} yet.`}</Text> : null}
      {comments.map((c) => (
        <Stack key={c.id} gap="base">
          <Comment
            {...props}
            comment={c}
            reply={write ? <ReplyBox action={action} fields={{ ...fields, parentId: c.id }} members={members} author={c.author.name} /> : null}
          />
          {c.replies.length > 0 ? (
            <div className={styles.replies}>
              <Stack gap="base">
                {c.replies.map((r) => (
                  <Comment key={r.id} {...props} comment={r} />
                ))}
              </Stack>
            </div>
          ) : null}
        </Stack>
      ))}
      {write ? (
        <Composer action={action} fields={fields} members={members} rows={2} submit={words.submit} label={`Write a ${words.one}`} placeholder={`Write a ${words.one}… use @ to mention`} />
      ) : (
        <Text tone="muted">{closed ? `${words.many} are closed.` : words.signIn}</Text>
      )}
    </Stack>
  );
}
