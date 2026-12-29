import preview from '#storybook/preview';
import { PostCard } from '@/features/community/components/PostCard';
import type { PostItem } from '@/features/community/api/feed';
import { daysAgo, ROBIN, saved } from './sample';

const post: PostItem = {
  id: 'post-1',
  channelId: 'channel-1',
  body: 'Hello everyone! What are you practising this week?',
  author: ROBIN,
  createdAt: daysAgo(1),
  pinned: false,
  hidden: false,
  locked: false,
  status: 'published',
  reactions: [{ emoji: '❤️', count: 2, mine: true }],
  commentCount: 3,
  canDelete: false,
  mine: false,
  photos: [],
};

const meta = preview.meta({ title: 'Components/Community/Post', component: PostCard, tags: ['autodocs'] });

export const Member = meta.story({ args: { post, action: saved, href: '/community/sample/posts/post-1', moderate: false, signedIn: true } });
export const Visitor = meta.story({ args: { post, action: saved, href: '/community/sample/posts/post-1', moderate: false, signedIn: false } });
export const Moderator = meta.story({ args: { post: { ...post, pinned: true, canDelete: true }, action: saved, href: null, moderate: true, signedIn: true } });
