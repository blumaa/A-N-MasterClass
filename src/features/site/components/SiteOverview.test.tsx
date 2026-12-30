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
          pages: [page({})],
          posts: [page({ id: 'b1', kind: 'post', slug: 'hello', title: 'Hello', isHome: false, published: null })],
        }}
      />,
    );
    expect(screen.getByRole('link', { name: /Home/ })).toHaveAttribute('href', '/studio/site/pages/p1');
    fireEvent.click(screen.getByRole('radio', { name: 'Blog posts 1' }));
    expect(screen.getByRole('button', { name: 'New post' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Hello/ })).toHaveAttribute('href', '/studio/site/pages/b1');
    expect(screen.getByText('Draft')).toBeInTheDocument();
  });

  it('warns about missing legal pages', () => {
    render(<LegalGaps gaps={['imprint', 'terms']} />);
    expect(screen.getByRole('alert')).toHaveTextContent(/Legal notice.*Terms/);
  });
});
