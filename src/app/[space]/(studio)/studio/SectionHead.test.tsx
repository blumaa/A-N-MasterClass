import { render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { Space } from '@/lib/data/types';
import { SectionHead } from './SectionHead';

vi.mock('next/navigation', () => ({ usePathname: () => '/studio/coupons' }));

const SPACE: Space = { id: 's1', organizationId: 'org', slug: 'fiddle', name: 'Fiddle', status: 'live', locale: 'en', isTest: false, libraryOn: false, frontPageText: null };

describe('SectionHead', () => {
  it('names the section, links the pages the role may open, marks the current one', () => {
    render(<SectionHead section="Sales" viewer={{ role: 'owner', space: SPACE }} />);
    expect(screen.getByRole('heading', { level: 1, name: 'Sales' })).toBeInTheDocument();
    const tabs = within(screen.getByRole('navigation', { name: 'Sales' }));
    expect(tabs.getAllByRole('link').map((l) => l.textContent)).toEqual(['Offers', 'Coupons', 'Payments']);
    expect(tabs.getByRole('link', { name: 'Coupons' })).toHaveAttribute('aria-current', 'page');
  });

  it('puts the create button beside the title', () => {
    render(<SectionHead section="Sales" viewer={{ role: 'owner', space: SPACE }} action={<button>New offer</button>} />);
    expect(within(screen.getByRole('banner')).getByRole('button', { name: 'New offer' })).toBeInTheDocument();
  });

  it('on the hub the space page is the front page', () => {
    render(<SectionHead section="Space page" viewer={{ role: 'shared', space: { ...SPACE, id: 'org' } }} />);
    expect(screen.getByRole('heading', { level: 1, name: 'Front page' })).toBeInTheDocument();
  });
});
