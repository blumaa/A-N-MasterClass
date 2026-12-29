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
    render(<PageEditor page={draftOnly} versions={[]} choices={{ program: [], offer: [] }} />);
    expect(screen.getByRole('button', { name: 'Publish' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Preview draft' })).toHaveAttribute('href', '/studio/site/pages/p1/preview');
    fireEvent.click(screen.getByRole('button', { name: 'Add section' }));
    expect(await screen.findByRole('menuitem', { name: 'Hero' })).toBeInTheDocument();
  });

  it('offers unpublish and version restore once published; publish only with changes', async () => {
    const at = new Date('2026-11-01T10:00:00Z');
    const { unmount } = render(
      <PageEditor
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
    render(<PageEditor page={{ ...draftOnly, published: [], publishedAt: at }} versions={[]} choices={{ program: [], offer: [] }} />);
    expect(screen.getByText('Unpublished changes')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Publish changes' })).toBeInTheDocument();
  });

  it('hides home and legal settings for a blog post', () => {
    render(<PageEditor page={{ ...draftOnly, kind: 'post' }} versions={[]} choices={{ program: [], offer: [] }} />);
    fireEvent.click(screen.getByRole('button', { name: 'Page settings' }));
    expect(screen.getByLabelText('Address')).toBeInTheDocument();
    expect(screen.queryByLabelText('Legal page')).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/home page/i)).not.toBeInTheDocument();
  });
});
