import preview from '#storybook/preview';
import { CommentThread } from '@/features/community/components/CommentThread';
import { daysAgo, KIM, MEMBERS, ROBIN, saved } from './sample';

const meta = preview.meta({ title: 'Components/Community/Replies', component: CommentThread, tags: ['autodocs'] });

const reply = { parentId: null, hidden: false, reactions: [], canDelete: false, mine: false };
const base = { action: saved, target: { type: 'post', id: 'post-1' } as const, members: MEMBERS, moderate: false };
const comments = [
  {
    ...reply,
    id: 'c1',
    body: 'The first knot, again.',
    author: KIM,
    createdAt: daysAgo(1),
    replies: [{ ...reply, id: 'c2', parentId: 'c1', body: 'Same here!', author: ROBIN, createdAt: daysAgo(0) }],
  },
];

export const Member = meta.story({ args: { ...base, comments, canComment: true } });
export const Closed = meta.story({ args: { ...base, comments, canComment: false, closed: true } });
export const Empty = meta.story({ args: { ...base, comments: [], canComment: true } });
