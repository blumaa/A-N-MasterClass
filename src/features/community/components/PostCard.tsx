// One post in a channel feed or on its own page. Pin, lock, hide, delete and report sit in the "…" menu;
// approve and reject stay in sight while a post waits.
import type { FormAction } from '@/components/ActionForm/ActionForm';
import { ActionForm } from '@/components/ActionForm/ActionForm';
import { AppLink } from '@/components/ui/links';
import { Badge, Card, CardBody, Inline, Stack, Text } from '@/components/ui/mds';
import { formatDate } from '@/lib/format/date';
import { POST_PHOTOS_MAX } from '@/lib/storage/communityFiles';
import type { PostItem } from '../api/feed';
import { Byline } from './Byline';
import { MentionBody } from './MentionBody';
import { MoreMenu, type MoreItem } from './MoreMenu';
import { PhotoAdder } from './PhotoAdder';
import { PostPhotos } from './PostPhotos';
import { ReactionBar } from './ReactionBar';

type Props = {
  post: PostItem;
  action: FormAction;
  /** Link to the post page; null when already on it. */
  href: string | null;
  moderate: boolean;
  signedIn: boolean;
  /** Report action (app/: it pushes to moderators). None: no Report. */
  report?: FormAction;
  /** Where to go after deleting (the post page itself would 404). */
  afterDelete?: string;
  /** Post page, author who may still post: room to add photos. */
  addPhotos?: boolean;
};

const STATUS_BADGE = { pending: 'Waiting for approval', rejected: 'Not approved' } as const;

const repliesLabel = (n: number): string => (n === 0 ? 'No replies yet' : n === 1 ? '1 reply' : `${n} replies`);

/** What the viewer may do from the "…" menu. */
function menuItems(post: PostItem, moderate: boolean, afterDelete: string | undefined): MoreItem[] {
  const id = { postId: post.id };
  const items: MoreItem[] = [];
  if (moderate) {
    items.push(
      { label: post.pinned ? 'Unpin' : 'Pin', fields: { op: 'pinPost', ...id, pinned: String(!post.pinned) } },
      { label: post.locked ? 'Unlock' : 'Lock', fields: { op: 'lockPost', ...id, locked: String(!post.locked) } },
      { label: post.hidden ? 'Unhide' : 'Hide', fields: { op: 'hidePost', ...id, hidden: String(!post.hidden) } },
    );
  }
  if (post.canDelete) {
    items.push({
      label: 'Delete',
      fields: { op: 'deletePost', ...id, ...(afterDelete ? { redirectTo: afterDelete } : {}) },
      confirm: { title: 'Delete this post?', description: 'Its replies are deleted too.' },
    });
  }
  return items;
}

const memberPhotosLabel = (n: number): string => `Sign in to see ${n === 1 ? 'the photo' : `${n} photos`}.`;

export function PostCard({ post, action, href, moderate, signedIn, report, afterDelete, addPhotos = false }: Props) {
  const room = POST_PHOTOS_MAX - post.photos.length;
  const review = (submit: string, decision: 'approve' | 'reject') => (
    <ActionForm action={action} inline submit={submit} fields={{ op: 'reviewPost', postId: post.id, decision }} />
  );
  return (
    <Card emphasis={post.pinned}>
      <CardBody>
        <Stack gap="tight">
          <Byline
            author={post.author}
            when={formatDate(post.createdAt)}
            badges={
              <>
                {post.pinned ? <Badge tone="accent">Pinned</Badge> : null}
                {post.hidden ? <Badge tone="warning">Hidden</Badge> : null}
                {post.locked ? <Badge tone="neutral">Locked</Badge> : null}
                {post.status === 'published' ? null : <Badge tone="warning">{STATUS_BADGE[post.status]}</Badge>}
              </>
            }
            menu={
              signedIn ? (
                <MoreMenu
                  label={`More for this post by ${post.author.name}`}
                  items={menuItems(post, moderate, afterDelete)}
                  action={action}
                  report={report && !post.mine ? { action: report, targetType: 'post', targetId: post.id } : undefined}
                />
              ) : null
            }
          />
          <MentionBody body={post.body} />
          <PostPhotos postId={post.id} photos={post.photos} action={action} remove={href === null && post.canDelete} />
          {post.memberPhotos ? <Text tone="muted">{memberPhotosLabel(post.memberPhotos)}</Text> : null}
          {addPhotos && room > 0 ? <PhotoAdder action={action} postId={post.id} channelId={post.channelId} room={room} /> : null}
          <Inline gap="base" wrap>
            <ReactionBar action={action} targetType="post" targetId={post.id} reactions={post.reactions} enabled={signedIn} />
            {href ? <AppLink href={href}>{repliesLabel(post.commentCount)}</AppLink> : null}
            {moderate && post.status !== 'published' ? review('Approve', 'approve') : null}
            {moderate && post.status === 'pending' ? review('Reject', 'reject') : null}
          </Inline>
        </Stack>
      </CardBody>
    </Card>
  );
}
