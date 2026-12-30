import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { SiteSection } from '@/lib/site/sections';
import { SectionEditor } from './SectionEditor';

vi.mock('../actions', () => ({ editSiteAction: vi.fn() }));
vi.mock('@/components/ImageUpload/actions', () => ({ requestImageUploadAction: vi.fn() }));

const faq: SiteSection = {
  id: 's1',
  kind: 'faq',
  hidden: false,
  fields: { heading: 'FAQ' },
  items: [{ question: 'Beginners?', answer: 'Yes.' }],
};

const hidden = (name: string) => document.querySelector(`input[type="hidden"][name="${name}"]`);

const edit = (label: string) => fireEvent.click(screen.getByRole('button', { name: `Edit ${label}` }));

describe('SectionEditor', () => {
  it('posts fields as f.<name> and item rows as i.<row>.<name>; rows can be added', () => {
    render(<SectionEditor pageId="p1" section={faq} choices={{ program: [], offer: [] }} first last />);
    expect(screen.getByText('FAQ · 1 question')).toBeInTheDocument();
    edit('FAQ');
    expect(screen.getByLabelText('Heading')).toHaveAttribute('name', 'f.heading');
    expect(screen.getByDisplayValue('Beginners?')).toHaveAttribute('name', 'i.0.question');
    fireEvent.click(screen.getByRole('button', { name: 'Add question' }));
    expect(document.querySelector('[name="i.1.question"]')).toHaveValue('');
    expect(hidden('op')).toHaveValue('updateSection');
    expect(hidden('sectionId')).toHaveValue('s1');
  });

  it('offers programs for a curriculum section', () => {
    const section: SiteSection = { id: 's2', kind: 'curriculum', hidden: false, fields: { heading: '', programSlug: 'b' }, items: [] };
    render(<SectionEditor pageId="p1" section={section} choices={{ program: [{ slug: "a", title: "A" }, { slug: "b", title: "B" }], offer: [] }} first last />);
    edit('Curriculum');
    expect(screen.getByLabelText(/^Program/)).toHaveValue('b');
    expect(screen.getByRole('option', { name: 'A' })).toBeInTheDocument();
  });

  it('offers offers for an offer section', () => {
    const section: SiteSection = { id: 's3', kind: 'offer', hidden: false, fields: { heading: '', offerSlug: '' }, items: [] };
    render(<SectionEditor pageId="p1" section={section} choices={{ program: [], offer: [{ slug: 'full', title: 'Full access' }] }} first last />);
    edit('Offer');
    expect(screen.getByRole('combobox', { name: /^Offer/ })).toHaveAttribute('name', 'f.offerSlug');
    expect(screen.getByRole('option', { name: 'Full access' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Choose an offer' })).toBeInTheDocument();
  });

  it('shows only the moves that make sense and labels hidden sections', async () => {
    render(<SectionEditor pageId="p1" section={{ ...faq, hidden: true }} choices={{ program: [], offer: [] }} first last={false} />);
    expect(screen.queryByRole('button', { name: 'Move up' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Move down' })).toBeInTheDocument();
    expect(screen.getByText('Hidden')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'More for FAQ' }));
    expect(await screen.findByRole('menuitem', { name: 'Show' })).toBeInTheDocument();
  });

  it('uses an image upload and a background choice for a hero', () => {
    const hero: SiteSection = { id: 'h', kind: 'hero', hidden: false, fields: { heading: 'Hi', image: 'sp/site/a.jpg', layout: 'split' }, items: [] };
    render(<SectionEditor pageId="p1" section={hero} choices={{ program: [], offer: [] }} images={{ 'sp/site/a.jpg': 'https://cdn.test/a.jpg' }} first last />);
    edit('Hero');
    expect(hidden('f.image')).toHaveValue('sp/site/a.jpg');
    expect(screen.getByRole('img', { name: 'Image preview' })).toHaveAttribute('src', 'https://cdn.test/a.jpg');
    expect(screen.getByLabelText('Layout')).toHaveValue('split');
    expect(screen.getByLabelText('Background')).toHaveValue('plain');
    expect(screen.getByRole('option', { name: 'Photo beside text' })).toBeInTheDocument();
  });
});
