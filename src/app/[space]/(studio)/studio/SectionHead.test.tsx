import { render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SectionHead } from './SectionHead';

vi.mock('next/navigation', () => ({ usePathname: () => '/studio/coupons' }));

describe('SectionHead', () => {
  it('names the section, links the pages the role may open, marks the current one', () => {
    render(<SectionHead section="Sales" role="admin" />);
    expect(screen.getByRole('heading', { level: 1, name: 'Sales' })).toBeInTheDocument();
    const tabs = within(screen.getByRole('navigation', { name: 'Sales' }));
    expect(tabs.getAllByRole('link').map((l) => l.textContent)).toEqual(['Offers', 'Coupons']);
    expect(tabs.getByRole('link', { name: 'Coupons' })).toHaveAttribute('aria-current', 'page');
  });
});
