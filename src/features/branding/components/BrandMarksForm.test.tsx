import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { BrandMarksForm } from './BrandMarksForm';

vi.mock('@/components/ImageUpload/actions', () => ({ requestImageUploadAction: vi.fn() }));

const src = (path: string) => `https://files.test/${path}`;
const hidden = (name: string) => document.querySelector<HTMLInputElement>(`input[type=hidden][name="${name}"]`)!.value;
const action = vi.fn(async () => null);

describe('BrandMarksForm', () => {
  it('posts the stored logo and favicon paths and previews them', () => {
    render(<BrandMarksForm action={action} marks={{ logoPath: 's/site/l.png', faviconPath: 's/site/f.png', headerDisplay: 'logo' }} siteTitle="Fiddle" canEditTitle imageSrc={src} />);
    expect(hidden('logoPath')).toBe('s/site/l.png');
    expect(hidden('faviconPath')).toBe('s/site/f.png');
    expect(document.querySelectorAll('img')).toHaveLength(2);
    expect(screen.getByRole('button', { name: 'Save header and icon' })).toBeInTheDocument();
  });

  it('posts empty paths when none are set', () => {
    render(<BrandMarksForm action={action} marks={{ logoPath: null, faviconPath: null, headerDisplay: 'logo' }} siteTitle="Fiddle" canEditTitle imageSrc={src} />);
    expect(hidden('logoPath')).toBe('');
    expect(hidden('faviconPath')).toBe('');
  });

  it('edits site title and header choice', () => {
    render(<BrandMarksForm action={action} marks={{ logoPath: null, faviconPath: null, headerDisplay: 'both' }} siteTitle="Fiddle" canEditTitle imageSrc={src} />);
    expect(screen.getByRole('textbox', { name: 'Site title' })).toHaveValue('Fiddle');
    const select = screen.getByRole('combobox', { name: 'Header shows' });
    expect(select).toHaveValue('both');
    expect([...select.querySelectorAll('option')].map((o) => o.textContent)).toEqual(['Logo', 'Site title', 'Logo and site title']);
  });

  it('hides the site title without settings access', () => {
    render(<BrandMarksForm action={action} marks={{ logoPath: null, faviconPath: null, headerDisplay: 'logo' }} siteTitle="Fiddle" canEditTitle={false} imageSrc={src} />);
    expect(screen.queryByRole('textbox', { name: 'Site title' })).toBeNull();
  });
});
