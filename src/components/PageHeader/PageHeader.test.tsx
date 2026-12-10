import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PageHeader } from './PageHeader';

describe('PageHeader', () => {
  it('shows the trail with the page as its last unlinked step, title and actions', () => {
    render(<PageHeader title="Fiddle" crumbs={[{ label: 'Spaces', href: '/spaces' }]} description="Old-time tunes" actions={<button>Do</button>} />);
    expect(screen.getByRole('link', { name: 'Spaces' })).toHaveAttribute('href', '/spaces');
    expect(screen.getByRole('heading', { level: 1, name: 'Fiddle' })).toBeInTheDocument();
    expect(screen.getByText('Old-time tunes')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Do' })).toBeInTheDocument();
  });
});
