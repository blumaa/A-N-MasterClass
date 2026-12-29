import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ALL_GROUP_FEATURES, type Channel, type Product } from '@/lib/data/types';
import type { CommunityPage } from '../api/feed';
import { ChannelChat } from './ChannelChat';
import { ChannelFeed } from './ChannelFeed';

type Open = Extract<CommunityPage, { kind: 'open' }>;

vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock('../uploadActions', () => ({ communityUploadAction: vi.fn() }));

const community: Product = {
  id: 'c1',
  spaceId: 's',
  kind: 'community',
  slug: 'circle',
  title: 'Circle',
  subtitle: null,
  status: 'published',
  position: 0,
  themeOverride: null,
  certificates: false,
  coverPath: null, onFrontPage: true,
};
const channel = (over: Partial<Channel> = {}): Channel => ({
  id: 'ch1',
  communityId: 'c1',
  accessGroupId: 'g1',
  title: 'News',
  kind: 'feed',
  privacy: 'public',
  readOnly: false,
  position: 0,
  ...over,
});

const page = (over: Partial<Open>): Open => ({
  kind: 'open',
  community,
  access: { read: true, staff: false, moderatePosts: false, moderateComments: false, groupIds: ['g1'], openGroups: [], spaceGroups: {}, ...ALL_GROUP_FEATURES },
  sections: [],
  channel: channel(),
  rules: { read: true, post: false, moderatePosts: false, moderateComments: false },
  posts: [],
  messages: [],
  members: [],
  ...over,
});

const action = vi.fn();

describe('ChannelFeed', () => {
  it('shows the composer when the viewer may post', () => {
    render(<ChannelFeed page={page({ rules: { read: true, post: true, moderatePosts: false, moderateComments: false } })} action={action} report={action} signedIn />);
    expect(screen.getByLabelText('Write in News')).toBeTruthy();
    expect(screen.getByText('No posts yet')).toBeTruthy();
    expect(screen.getByText('Add photos')).toBeTruthy();
  });

  it('shows post photos in the feed, without removal there', () => {
    const post = {
      id: 'p1',
      channelId: 'ch1',
      body: 'look',
      author: { id: 'u1', name: 'Robin' },
      createdAt: new Date('2026-11-10T12:00:00Z'),
      pinned: false,
      hidden: false,
      locked: false,
      status: 'published' as const,
      reactions: [],
      commentCount: 0,
      canDelete: true,
      mine: true,
      photos: [{ id: 'ph1', href: '/community/circle/posts/p1/photos/ph1', thumbHref: '/community/circle/posts/p1/photos/ph1?size=thumb' }],
    };
    render(<ChannelFeed page={page({ posts: [post] })} action={action} report={action} signedIn />);
    expect(screen.getByRole('img', { name: 'Photo 1 of 1' })).toHaveAttribute('src', post.photos[0].thumbHref);
    expect(screen.queryByText('Remove photo')).toBeNull();
  });

  it('offers Report on posts by others to signed-in viewers', () => {
    const post = {
      id: 'p1',
      channelId: 'ch1',
      body: 'hello',
      author: { id: 'u1', name: 'Robin' },
      createdAt: new Date('2026-11-10T12:00:00Z'),
      pinned: false,
      hidden: false,
      locked: false,
      status: 'published' as const,
      reactions: [],
      commentCount: 0,
      canDelete: false,
      mine: false,
      photos: [],
    };
    const posts = [post, { ...post, id: 'p2', mine: true }];
    const { rerender } = render(<ChannelFeed page={page({ posts })} action={action} report={action} signedIn />);
    expect(screen.getAllByRole('button', { name: 'More for this post by Robin' })).toHaveLength(1);
    rerender(<ChannelFeed page={page({ posts })} action={action} report={action} signedIn={false} />);
    expect(screen.queryByRole('button', { name: /^More/ })).toBeNull();
  });

  it('explains read-only channels instead of a composer', () => {
    render(<ChannelFeed page={page({ channel: channel({ readOnly: true }) })} action={action} report={action} signedIn />);
    expect(screen.queryByLabelText('Write in News')).toBeNull();
    expect(screen.getByText('Only staff post in this group.')).toBeTruthy();
  });
});

describe('channel heading', () => {
  const sections = [{ id: 's', label: 'Fiddle', channels: [channel()] }];

  it('names the space the channel belongs to, feed and chat', () => {
    const { rerender } = render(<ChannelFeed page={page({ sections })} action={action} report={action} signedIn />);
    expect(screen.getByText('Fiddle')).toBeInTheDocument();
    rerender(<ChannelChat page={page({ sections })} action={action} report={action} signedIn />);
    expect(screen.getByText('Fiddle')).toBeInTheDocument();
  });
});

describe('ChannelChat', () => {
  const chat = channel({ kind: 'chat', title: 'Lounge' });
  const line = {
    id: 'm1',
    body: 'hello',
    author: { id: 'p1', name: 'Robin' },
    createdAt: new Date('2026-11-10T12:00:00Z'),
    canDelete: true,
    mine: false,
    attachment: null,
  };

  it('lists messages with delete and report where allowed, and a send box', () => {
    render(<ChannelChat page={page({ channel: chat, rules: { read: true, post: true, moderatePosts: false, moderateComments: false }, messages: [line, { ...line, id: 'm2', body: 'mine', author: { id: 'p2', name: 'Me' }, mine: true }] })} action={action} report={action} signedIn />);
    expect(screen.getByText('hello')).toBeTruthy();
    expect(screen.getByText('Robin')).toBeTruthy();
    const menu = (name: string) => {
      fireEvent.click(screen.getByRole('button', { name: `More for this message by ${name}` }));
      const list = screen.getByRole('menu', { name: `More for this message by ${name}` });
      return within(list).getAllByRole('menuitem').map((i) => i.textContent);
    };
    expect(menu('Robin')).toEqual(['Delete', 'Report']);
    expect(menu('Me')).toEqual(['Delete']);
    expect(screen.getByLabelText('Message Lounge')).toBeTruthy();
    expect(screen.getByText('Attach a file')).toBeTruthy();
  });

  it('shows a file-only line as its attachment', () => {
    const file = { name: 'Notes.pdf', type: 'application/pdf', size: 1200, image: false, href: '/community/circle/attachments/m1' };
    render(<ChannelChat page={page({ channel: chat, messages: [{ ...line, body: '', attachment: file }] })} action={action} report={action} signedIn />);
    expect(screen.getByRole('link', { name: 'Notes.pdf' })).toHaveAttribute('href', file.href);
  });

  it('read-only chat: no send box', () => {
    render(<ChannelChat page={page({ channel: { ...chat, readOnly: true }, messages: [] })} action={action} report={action} signedIn={false} />);
    expect(screen.queryByLabelText('Message Lounge')).toBeNull();
    expect(screen.getByText('No messages yet')).toBeTruthy();
    expect(screen.getByText('Only staff send in this group.')).toBeTruthy();
  });
});
