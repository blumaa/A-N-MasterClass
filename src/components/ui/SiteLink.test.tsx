import { render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { SiteLink } from './SiteLink';

vi.mock('next/link', () => ({
  default: ({ children }: { children: ReactNode }) => <span data-testid="next">{children}</span>,
  useLinkStatus: () => ({ pending: false }),
}));

describe('SiteLink', () => {
  it('uses next/link for pages, a plain anchor for hand-offs (no prefetch, no token per view)', () => {
    render(<SiteLink href="/library">Library</SiteLink>);
    expect(screen.getByTestId('next')).toHaveTextContent('Library');
    render(<SiteLink href="/open/natasha?next=%2F">Natasha</SiteLink>);
    expect(screen.getByRole('link', { name: 'Natasha' })).toHaveAttribute('href', '/open/natasha?next=%2F');
  });
});
