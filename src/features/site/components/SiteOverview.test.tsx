import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { Page } from '@/lib/data/types';
import { LegalGaps, SiteOverview } from './SiteOverview';

vi.mock('next/navigation', () => ({ usePathname: () => '/studio/site' }));
vi.mock('../actions', () => ({ editSiteAction: vi.fn() }));

const page = (over: Partial<Page>): Page => ({
  id: 'p1',
  spaceId: 's',
  kind: 'page',
  slug: 'home',
  title: 'Home',
  isHome: true,
  legalKind: null,
  seoTitle: null,
  seoDescription: null,
  draft: [],
  published: [],
  publishedAt: new Date(),
  updatedAt: new Date(),
  ...over,
});

describe('SiteOverview', () => {
  it('lists pages, and posts one press away, with status', () => {
    render(
      <SiteOverview
        site={{
          blog: { on: true, linked: true },
          pages: [page({})],
          posts: [page({ id: 'b1', kind: 'post', slug: 'hello', title: 'Hello', isHome: false, published: null })],
        }}
      />,
    );
    expect(screen.getByRole('link', { name: /Home/ })).toHaveAttribute('href', '/studio/site/pages/p1');
    fireEvent.click(screen.getByRole('radio', { name: 'Blog posts' }));
    expect(screen.getByRole('button', { name: 'New post' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Hello/ })).toHaveAttribute('href', '/studio/site/pages/b1');
    expect(screen.getByText('Draft')).toBeInTheDocument();
  });

  it('switches the blog, beside the posts only', () => {
    const view = render(<SiteOverview site={{ pages: [page({})], posts: [], blog: { on: true, linked: true } }} />);
    expect(screen.queryByText('Show blog')).toBeNull();
    fireEvent.click(screen.getByRole('radio', { name: 'Blog posts' }));
    expect(screen.getByRole('heading', { name: 'Show blog' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'View blog' })).toHaveAttribute('href', '/blog');
    fireEvent.click(screen.getByRole('button', { name: 'Turn off' }));
    expect(document.querySelector('[name="op"][value="showBlog"]')).not.toBeNull();
    view.rerender(<SiteOverview site={{ pages: [page({})], posts: [], blog: { on: false, linked: true } }} />);
    expect(screen.getByRole('button', { name: 'Turn on' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'View blog' })).toBeNull();
  });

  it('says when no menu links the blog', () => {
    render(<SiteOverview site={{ pages: [], posts: [], blog: { on: true, linked: false } }} />);
    fireEvent.click(screen.getByRole('radio', { name: 'Blog posts' }));
    expect(screen.getByRole('link', { name: 'Add it to the menu' })).toHaveAttribute('href', '/studio/site/navigation');
  });

  it('warns about missing legal pages', () => {
    render(<LegalGaps gaps={['imprint', 'terms']} />);
    expect(screen.getByRole('alert')).toHaveTextContent(/Legal notice.*Terms/);
  });
});
