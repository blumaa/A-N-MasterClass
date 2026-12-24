import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SiteLink } from './SiteLink';

vi.mock('next/link', () => ({ default: ({ children }: { children: string }) => <span>{`next:${children}`}</span> }));

describe('SiteLink', () => {
  it('uses next/link for pages, a plain anchor for hand-offs (no prefetch, no token per view)', () => {
    render(<SiteLink href="/library">Library</SiteLink>);
    expect(screen.getByText('next:Library')).toBeInTheDocument();
    render(<SiteLink href="/open/natasha?next=%2F">Natasha</SiteLink>);
    expect(screen.getByRole('link', { name: 'Natasha' })).toHaveAttribute('href', '/open/natasha?next=%2F');
  });
});
