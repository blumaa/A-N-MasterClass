import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ListBrowser, type ListSection } from './ListBrowser';

let path = '/offers';
vi.mock('next/navigation', () => ({ usePathname: () => path }));

const pages: ListSection = {
  value: 'pages',
  label: 'Pages',
  action: <button type="button">New page</button>,
  rows: [
    { href: '/site/1', title: 'Home', description: 'Home page' },
    { href: '/site/2', title: 'About us', words: 'imprint' },
  ],
  empty: { title: 'No pages yet', description: 'Start with a home page.' },
};
const posts: ListSection = {
  value: 'posts',
  label: 'Posts',
  action: <button type="button">New post</button>,
  rows: [{ href: '/site/3', title: 'Hello' }],
  empty: { title: 'No posts yet', description: 'News or tips.' },
};

const titles = () => screen.queryAllByRole('listitem').map((li) => li.textContent);
const search = (value: string) => fireEvent.change(screen.getByRole('searchbox', { name: 'Search' }), { target: { value } });
const show = (sections: ListSection[]) => <ListBrowser label="Search your pages" sections={sections} />;

beforeEach(() => {
  path = '/site';
  Element.prototype.scrollIntoView = vi.fn();
});

describe('ListBrowser: one section', () => {
  it('has the create button and the list, no switch', () => {
    render(show([pages]));
    expect(screen.getByRole('button', { name: 'New page' })).toBeInTheDocument();
    expect(within(screen.getByRole('list', { name: 'Pages' })).getAllByRole('link')).toHaveLength(2);
    expect(screen.queryByRole('radio')).toBeNull();
  });

  it('finds while typing in title, description and extra words', () => {
    render(show([pages]));
    search('home page');
    expect(titles()).toEqual(['HomeHome page']);
    search('imprint');
    expect(titles()).toEqual(['About us']);
  });

  it('says when nothing matches', () => {
    render(show([pages]));
    search('zzz');
    expect(screen.getByText('Nothing matches')).toBeInTheDocument();
    expect(screen.getByText('Try other words.')).toBeInTheDocument();
  });

  it('empty: says so, keeps the create button, has no search', () => {
    render(show([{ ...pages, rows: [] }]));
    expect(screen.getByText('No pages yet')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'New page' })).toBeInTheDocument();
    expect(screen.queryByRole('searchbox')).toBeNull();
  });

  it('shows a row that cannot open without a link', () => {
    render(show([{ ...pages, rows: [{ key: 'a', title: 'a@example.com' }] }]));
    expect(titles()).toEqual(['a@example.com']);
    expect(screen.queryByRole('link')).toBeNull();
  });
});

describe('ListBrowser: several sections', () => {
  it('shows one at a time, with its own create button', () => {
    render(show([pages, posts]));
    fireEvent.click(screen.getByRole('radio', { name: 'Posts' }));
    expect(titles()).toEqual(['Hello']);
    expect(screen.getByRole('button', { name: 'New post' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'New page' })).toBeNull();
  });

  it('no match here: says where else to look; names stay plain words', () => {
    render(show([pages, posts]));
    search('hello');
    expect(screen.getByRole('radio', { name: 'Pages' })).toBeChecked();
    expect(screen.getByText('Look in Posts.')).toBeInTheDocument();
  });

  it('starts in the section of the open item, also on a page under it', () => {
    path = '/site/3/members';
    render(show([pages, posts]));
    expect(screen.getByRole('link', { name: 'Hello' })).toHaveAttribute('aria-current', 'page');
  });

  it('follows an item opened from elsewhere and empties a search that hides it', () => {
    const { rerender } = render(show([pages, posts]));
    search('home');
    path = '/site/3';
    rerender(show([pages, posts]));
    expect(titles()).toEqual(['Hello']);
    expect(screen.getByRole('searchbox', { name: 'Search' })).toHaveValue('');
    expect(Element.prototype.scrollIntoView).toHaveBeenCalled();
  });

  it('keeps a search that shows the open item', () => {
    const { rerender } = render(show([pages, posts]));
    search('home');
    path = '/site/1';
    rerender(show([pages, posts]));
    expect(screen.getByRole('searchbox', { name: 'Search' })).toHaveValue('home');
  });
});
