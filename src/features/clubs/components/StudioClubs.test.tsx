import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { Product } from '@/lib/data/types';
import { ClubHead, ClubList, ClubMembers, ClubSettings } from './StudioClubs';

vi.mock('next/navigation', () => ({ usePathname: () => '/studio/clubs/c1/members', useRouter: () => ({}) }));
vi.mock('../actions', () => ({ editClubsAction: vi.fn() }));
vi.mock('@/components/ImageUpload/actions', () => ({ requestImageUploadAction: vi.fn() }));

const club = { id: 'c1', slug: 'book-club', title: 'Book club', subtitle: null, status: 'draft', coverPath: null } as Product;

describe('ClubList', () => {
  it('links each club to its page with status, price and member count', () => {
    render(<ClubList clubs={[{ club, memberCount: 1, price: 'Free' }, { club: { ...club, id: 'c2', title: 'Film club' }, memberCount: 3, price: '€10.00' }]} />);
    const list = within(screen.getByRole('list', { name: 'Clubs' }));
    expect(list.getByRole('link', { name: /Book club/ })).toHaveAttribute('href', '/studio/clubs/c1');
    expect(list.getByText('Free · 1 member')).toBeInTheDocument();
    expect(list.getByText('€10.00 · 3 members')).toBeInTheDocument();
  });

  it('says when there are none', () => {
    render(<ClubList clubs={[]} />);
    expect(screen.getByText('No clubs yet')).toBeInTheDocument();
  });
});

describe('NewClub', () => {
  it('asks only for a title and says it is free', () => {
    render(<ClubList clubs={[]} />);
    fireEvent.click(screen.getByRole('button', { name: 'New club' }));
    expect(screen.getAllByRole('textbox')).toHaveLength(1);
    expect(screen.getByText(/free to join/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Create club' })).toBeInTheDocument();
  });
});

describe('ClubHead', () => {
  const head = (over: Partial<Product> = {}, channelHref: string | null = '/open-community?next=x') =>
    render(<ClubHead club={{ ...club, ...over }} channelHref={channelHref} />);

  it('draft: says members cannot see it and offers Publish', () => {
    head();
    expect(screen.getByRole('heading', { level: 2, name: 'Book club' })).toBeInTheDocument();
    expect(screen.getByText(/Only staff see this club/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Publish club' })).toBeInTheDocument();
  });

  it('published: no draft notice', () => {
    head({ status: 'published' });
    expect(screen.queryByText(/Only staff see this club/)).toBeNull();
    expect(screen.queryByRole('button', { name: 'Publish club' })).toBeNull();
  });

  it('keeps delete in the menu and asks first', async () => {
    head();
    fireEvent.click(screen.getByRole('button', { name: 'More for Book club' }));
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Delete club' }));
    expect(await screen.findByText('Delete "Book club"?')).toBeInTheDocument();
  });

  it('has a tab per page, the open one current', () => {
    head();
    const tabs = within(screen.getByRole('navigation', { name: 'Club' }));
    expect(tabs.getAllByRole('link').map((a) => a.getAttribute('href'))).toEqual([
      '/studio/clubs/c1',
      '/studio/clubs/c1/members',
      '/studio/clubs/c1/email',
      '/studio/clubs/c1/settings',
    ]);
    expect(tabs.getByRole('link', { name: 'Members' })).toHaveAttribute('aria-current', 'page');
  });

  it('links to the automatic group; none once staff deleted it', () => {
    head();
    expect(screen.getByRole('link', { name: 'Open club group' })).toHaveAttribute('href', '/open-community?next=x');
    cleanup();
    head({}, null);
    expect(screen.queryByRole('link', { name: 'Open club group' })).toBeNull();
  });
});

describe('ClubMembers', () => {
  it('lists members with remove', () => {
    render(<ClubMembers clubId="c1" members={[{ profileId: 'p1', name: 'Robin', joinedAt: new Date('2026-12-20T12:00:00Z') }]} locale="en" />);
    const members = within(screen.getByRole('list', { name: 'Members' }));
    expect(members.getByText('Robin')).toBeInTheDocument();
    expect(members.getByRole('button', { name: 'Remove Robin' })).toBeInTheDocument();
  });

  it('says when nobody joined', () => {
    render(<ClubMembers clubId="c1" members={[]} locale="en" />);
    expect(screen.getByText('Nobody joined yet')).toBeInTheDocument();
  });
});

describe('ClubSettings', () => {
  it('edits details', () => {
    render(<ClubSettings club={club} imageSrc={String} />);
    expect(screen.getByDisplayValue('Book club')).toBeInTheDocument();
  });
});
