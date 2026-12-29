import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { AppNav } from './AppNav';

vi.mock('next/navigation', () => ({ usePathname: () => '/studio/offers/o1' }));

describe('AppNav', () => {
  it('marks the current section', () => {
    render(
      <AppNav
        label="Studio"
        items={[
          { href: '/studio', label: 'Programs' },
          { href: '/studio/offers', label: 'Offers' },
        ]}
      />,
    );
    expect(screen.getByRole('link', { name: 'Offers' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Programs' })).not.toHaveAttribute('aria-current');
    expect(screen.getByRole('navigation', { name: 'Studio' })).toBeInTheDocument();
  });

  it('marks a section while on any of its pages', () => {
    render(<AppNav label="Studio" items={[{ href: '/studio', label: 'Programs' }, { href: '/studio/sales', label: 'Sales', pages: ['/studio/sales', '/studio/offers'] }]} />);
    expect(screen.getByRole('link', { name: 'Sales' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Programs' })).not.toHaveAttribute('aria-current');
  });
});
