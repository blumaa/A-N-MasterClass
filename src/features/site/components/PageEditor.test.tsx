import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { Page } from '@/lib/data/types';
import { PageEditor } from './PageEditor';

vi.mock('../actions', () => ({ editSiteAction: vi.fn() }));
vi.mock('@/components/ImageUpload/actions', () => ({ requestImageUploadAction: vi.fn() }));

const draftOnly: Page = {
  id: 'p1',
  spaceId: 's',
  kind: 'page',
  slug: 'about',
  title: 'About',
  isHome: false,
  legalKind: null,
  seoTitle: null,
  seoDescription: null,
  draft: [{ id: 's1', kind: 'text', hidden: false, fields: { heading: 'Hi', body: 'x' }, items: [] }],
  published: null,
  publishedAt: null,
  updatedAt: new Date(),
};

describe('PageEditor', () => {
  it('offers publish for a draft page and links the preview', async () => {
    render(<PageEditor visible page={draftOnly} versions={[]} choices={{ program: [], offer: [] }} />);
    expect(screen.getByRole('button', { name: 'Publish' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Preview draft' })).toHaveAttribute('href', '/studio/site/pages/p1/preview');
    fireEvent.click(screen.getByRole('button', { name: 'Add section' }));
    expect(await screen.findByRole('menuitem', { name: 'Hero' })).toBeInTheDocument();
  });

  it('offers unpublish and version restore once published; publish only with changes', async () => {
    const at = new Date('2026-11-01T10:00:00Z');
    const { unmount } = render(
      <PageEditor
        visible
        page={{ ...draftOnly, published: draftOnly.draft, publishedAt: at }}
        versions={[{ id: 'v1', pageId: 'p1', sections: [], publishedAt: at }]}
        choices={{ program: [], offer: [] }}
      />,
    );
    expect(screen.queryByRole('button', { name: /^Publish/ })).toBeNull();
    expect(screen.getByRole('link', { name: 'View live page' })).toHaveAttribute('href', '/about');
    expect(screen.getByRole('button', { name: 'Restore' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'More for About' }));
    expect(await screen.findByRole('menuitem', { name: 'Unpublish' })).toBeInTheDocument();
    unmount();
    render(<PageEditor visible page={{ ...draftOnly, published: [], publishedAt: at }} versions={[]} choices={{ program: [], offer: [] }} />);
    expect(screen.getByText('Unpublished changes')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Publish changes' })).toBeInTheDocument();
  });

  it('hides home and legal settings for a blog post', () => {
    render(<PageEditor visible page={{ ...draftOnly, kind: 'post' }} versions={[]} choices={{ program: [], offer: [] }} />);
    fireEvent.click(screen.getByRole('button', { name: 'Post settings' }));
    expect(screen.getByLabelText('Address')).toBeInTheDocument();
    expect(screen.queryByLabelText('Legal page')).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/home page/i)).not.toBeInTheDocument();
  });

  it('says "post" on a blog post', async () => {
    const post: Page = { ...draftOnly, kind: 'post', slug: 'hello', title: 'Hello', published: draftOnly.draft, publishedAt: new Date() };
    render(<PageEditor visible page={post} versions={[]} choices={{ program: [], offer: [] }} />);
    expect(screen.getByRole('link', { name: 'View live post' })).toHaveAttribute('href', '/blog/hello');
    fireEvent.click(screen.getByRole('button', { name: 'More for Hello' }));
    expect(await screen.findByRole('menuitem', { name: 'Delete post' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('menuitem', { name: 'Unpublish' }));
    expect(await screen.findByText('Unpublish this post?')).toBeInTheDocument();
  });

  it('says why visitors do not see a published post while the blog is off', () => {
    const post: Page = { ...draftOnly, kind: 'post', published: draftOnly.draft, publishedAt: new Date() };
    render(<PageEditor visible={false} page={post} versions={[]} choices={{ program: [], offer: [] }} />);
    expect(screen.getByText('Your blog is off, so visitors do not see this post.')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'View live post' })).toBeNull();
  });
});
