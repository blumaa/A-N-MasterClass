import { render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { Product } from '@/lib/data/types';
import { ClubEditor, ClubList } from './StudioClubs';

vi.mock('../actions', () => ({ editClubsAction: vi.fn() }));
vi.mock('@/components/ImageUpload/actions', () => ({ requestImageUploadAction: vi.fn() }));

const club = { id: 'c1', slug: 'book-club', title: 'Book club', subtitle: null, status: 'draft', coverPath: null } as Product;

describe('ClubList', () => {
  it('links each club to its page with status and member count', () => {
    render(<ClubList clubs={[{ club, memberCount: 1 }, { club: { ...club, id: 'c2', title: 'Film club' }, memberCount: 3 }]} />);
    const list = within(screen.getByRole('list', { name: 'Clubs' }));
    expect(list.getByRole('link', { name: /Book club/ })).toHaveAttribute('href', '/studio/clubs/c1');
    expect(list.getByText('1 member')).toBeInTheDocument();
    expect(list.getByText('3 members')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Create club' })).toBeInTheDocument();
  });

  it('says when there are none', () => {
    render(<ClubList clubs={[]} />);
    expect(screen.getByText('No clubs yet')).toBeInTheDocument();
  });
});

describe('ClubEditor', () => {
  const editor = (members: { profileId: string; name: string; joinedAt: Date }[], over: Partial<Product> = {}, channelHref: string | null = '/open-community?next=x') =>
    render(
      <ClubEditor club={{ ...club, ...over }} channelHref={channelHref} members={members} imageSrc={String} locale="en">
        <p>Meetings here</p>
      </ClubEditor>,
    );

  it('edits details, lists members and offers delete', () => {
    editor([{ profileId: 'p1', name: 'Robin', joinedAt: new Date('2026-12-20T12:00:00Z') }]);
    expect(screen.getByRole('heading', { level: 1, name: 'Book club' })).toBeInTheDocument();
    expect(screen.getByDisplayValue('Book club')).toBeInTheDocument();
    const members = within(screen.getByRole('list', { name: 'Members' }));
    expect(members.getByText('Robin')).toBeInTheDocument();
    expect(members.getByRole('button', { name: 'Remove Robin' })).toBeInTheDocument();
    expect(screen.getByText('Meetings here')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Delete club' })).toBeInTheDocument();
  });

  it('draft: says members cannot see it and offers Publish', () => {
    editor([]);
    expect(screen.getByText(/Only staff see this club/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Publish club' })).toBeInTheDocument();
  });

  it('published: no draft notice', () => {
    editor([], { status: 'published' });
    expect(screen.queryByText(/Only staff see this club/)).toBeNull();
    expect(screen.queryByRole('button', { name: 'Publish club' })).toBeNull();
  });

  it('links to the automatic channel, no channel form', () => {
    editor([]);
    expect(screen.getByRole('link', { name: 'Open club channel' })).toHaveAttribute('href', '/open-community?next=x');
    expect(screen.queryByLabelText('Channel title')).toBeNull();
  });

  it('no channel link once staff deleted the channel', () => {
    editor([], {}, null);
    expect(screen.queryByRole('link', { name: 'Open club channel' })).toBeNull();
  });

  it('says when nobody joined', () => {
    editor([]);
    expect(screen.getByText('Nobody joined yet')).toBeInTheDocument();
  });
});
