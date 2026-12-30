import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { NavEditor } from './NavEditor';

vi.mock('../actions', () => ({ editSiteAction: vi.fn() }));

describe('NavEditor', () => {
  it('posts header and footer rows; a button adds one', () => {
    render(<NavEditor header={[{ label: 'About', href: '/about' }]} footer={[]} blogOn />);
    expect(screen.getByDisplayValue('About')).toHaveAttribute('name', 'header.0.label');
    expect(screen.getByDisplayValue('/about')).toHaveAttribute('name', 'header.0.href');
    fireEvent.click(screen.getByRole('button', { name: 'Add header link' }));
    expect(document.querySelector('[name="header.1.label"]')).toHaveValue('');
    fireEvent.click(screen.getByRole('button', { name: 'Add footer link' }));
    expect(document.querySelector('[name="footer.0.label"]')).toHaveValue('');
    expect(document.querySelector('input[type="hidden"][name="op"]')).toHaveValue('saveNav');
  });

  it('says that blog links are hidden while the blog is off', () => {
    render(<NavEditor header={[{ label: 'Blog', href: '/blog' }]} footer={[]} blogOn={false} />);
    expect(screen.getByText(/Your blog is off/)).toBeInTheDocument();
  });
});
