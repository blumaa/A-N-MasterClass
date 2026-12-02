import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { CoachingTabs } from './CoachingTabs';

const path = vi.hoisted(() => ({ current: '/studio/coaching' }));
vi.mock('next/navigation', () => ({ usePathname: () => path.current }));

describe('CoachingTabs', () => {
  it('links each section and marks the one the path sits under', () => {
    path.current = '/studio/coaching/availability';
    render(<CoachingTabs />);
    const nav = screen.getByRole('navigation', { name: 'Coaching' });
    expect(nav).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Sessions' })).toHaveAttribute('href', '/studio/coaching');
    expect(screen.getByRole('link', { name: 'Products' })).toHaveAttribute('href', '/studio/coaching/products');
    expect(screen.getByRole('link', { name: 'Availability' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Sessions' })).not.toHaveAttribute('aria-current');
  });
});
