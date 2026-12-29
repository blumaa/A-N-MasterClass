import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { DEFAULT_BRAND } from '@/tokens/resolveBrand';
import { BrandingEditor } from './BrandingEditor';

const action = vi.fn(async () => null);

describe('BrandingEditor', () => {
  it('previews colours live and blocks saving while contrast fails', () => {
    const { container } = render(<BrandingEditor look="personal" action={action} colors={DEFAULT_BRAND} fonts={{ heading: null, body: null }} />);
    const save = screen.getByRole('button', { name: 'Save branding' });
    expect(save).toBeEnabled();
    expect(screen.queryByRole('alert')).toBeNull();

    fireEvent.change(screen.getByLabelText('Text'), { target: { value: '#cccccc' } });

    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent('Some text would be hard to read');
    // Names only the colour just changed, not every colour the failing pairs depend on.
    expect(alert).toHaveTextContent('Change Text, or');
    expect(alert).not.toHaveTextContent('Page background');
    expect(alert).not.toHaveTextContent('--mds');
    expect(save).toBeDisabled();
    const preview = container.querySelector<HTMLElement>('[data-preview]')!;
    expect(preview.style.getPropertyValue('--mds-text-primary')).toBe('#cccccc');
  });

  it('"Use readable colours" fixes the colour just changed and allows saving', () => {
    render(<BrandingEditor look="personal" action={action} colors={DEFAULT_BRAND} fonts={{ heading: null, body: null }} />);
    fireEvent.change(screen.getByLabelText('Text'), { target: { value: '#cccccc' } });
    fireEvent.click(screen.getByRole('button', { name: 'Use readable colours' }));
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByRole('button', { name: 'Save branding' })).toBeEnabled();
    expect(screen.getByLabelText('Text')).not.toHaveValue('#cccccc');
    expect(screen.getByLabelText('Page background')).toHaveValue(DEFAULT_BRAND.page);
  });

  it('shows the saved colours after the page refreshes (reset to defaults)', () => {
    const custom = { ...DEFAULT_BRAND, accent: '#1d4ed8' };
    const { rerender } = render(<BrandingEditor look="personal" action={action} colors={custom} fonts={{ heading: 'lora', body: null }} />);
    expect(screen.getByLabelText('Accent')).toHaveValue('#1d4ed8');
    rerender(<BrandingEditor look="personal" action={action} colors={DEFAULT_BRAND} fonts={{ heading: null, body: null }} />);
    expect(screen.getByLabelText('Accent')).toHaveValue(DEFAULT_BRAND.accent);
    expect(screen.getByLabelText('Heading font')).toHaveValue('');
  });

  it('offers font selects for a space, none for a program override', () => {
    render(<BrandingEditor look="personal" action={action} colors={DEFAULT_BRAND} fonts={{ heading: 'lora', body: null }} />);
    expect(screen.getByLabelText('Heading font')).toHaveValue('lora');
    expect(screen.getByLabelText('Body font')).toHaveValue('');
  });

  it('picks a look: the preview follows', () => {
    const { container } = render(<BrandingEditor look="personal" action={action} colors={DEFAULT_BRAND} fonts={{ heading: null, body: null }} />);
    const preview = container.querySelector<HTMLElement>('[data-preview]')!;
    const page = preview.style.getPropertyValue('--mds-surface-page');
    expect(screen.getByRole('radio', { name: 'Personal' })).toBeChecked();
    fireEvent.click(screen.getByRole('radio', { name: 'Stage' }));
    expect(screen.getByRole('radio', { name: 'Stage' })).toBeChecked();
    expect(preview.style.getPropertyValue('--mds-surface-page')).not.toBe(page);
    expect(preview.style.getPropertyValue('--mds-font-display')).toContain('archivo');
    expect(screen.getAllByRole('radio')).toHaveLength(5);
  });

  it('own font wins over the letters of the look', () => {
    const { container } = render(<BrandingEditor look="stage" action={action} colors={DEFAULT_BRAND} fonts={{ heading: 'lora', body: null }} />);
    const preview = container.querySelector<HTMLElement>('[data-preview]')!;
    expect(preview.style.getPropertyValue('--mds-font-display')).toContain('lora');
    expect(preview.style.getPropertyValue('--mds-font-body')).toContain('archivo');
  });

  it('program mode: carries the product id, no fonts', () => {
    const { container } = render(<BrandingEditor look="personal" action={action} colors={DEFAULT_BRAND} productId="prod-1" />);
    expect(screen.queryByLabelText('Heading font')).toBeNull();
    expect(screen.queryByRole('radio')).toBeNull();
    expect(container.querySelector('input[name="productId"]')).toHaveValue('prod-1');
  });

  it('toasts a save and shows a failure inline', async () => {
    const save = vi.fn(async () => ({ message: 'Saved', saved: true }));
    render(<BrandingEditor look="personal" action={save} colors={DEFAULT_BRAND} fonts={{ heading: null, body: null }} />);
    fireEvent.click(screen.getByRole('button', { name: 'Save branding' }));
    const region = screen.getByRole('region', { name: 'Status messages' });
    expect(await within(region).findByText('Saved')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('shows a failed save as an alert', async () => {
    const fail = vi.fn(async () => ({ message: 'No permission.', saved: false }));
    render(<BrandingEditor look="personal" action={fail} colors={DEFAULT_BRAND} fonts={{ heading: null, body: null }} />);
    fireEvent.click(screen.getByRole('button', { name: 'Save branding' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('No permission.');
  });
});
