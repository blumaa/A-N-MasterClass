import { render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { OwnFrontPage } from './OwnFrontPage';

vi.mock('../frontPageActions', () => ({ frontPageAction: vi.fn() }));

describe('own part of the front page', () => {
  it('shows the text and one row per product with the opposite action', () => {
    const product = { id: 'p1', kind: 'program', title: 'Shibari 101', onFrontPage: true } as const;
    render(<OwnFrontPage text="Rope" products={[product, { id: 'p2', kind: 'club', title: 'Book club', onFrontPage: false }]} />);
    expect(screen.getByLabelText('Text')).toHaveValue('Rope');
    const [first, second] = screen.getAllByRole('listitem').map((row) => within(row));
    expect(first.getByRole('button', { name: 'Hide' })).toBeInTheDocument();
    expect(second.getByText('Hidden there')).toBeInTheDocument();
    expect(second.getByRole('button', { name: 'Show' })).toBeInTheDocument();
  });

  it('nothing published: says so', () => {
    render(<OwnFrontPage text={null} products={[]} />);
    expect(screen.getByText('Nothing published yet')).toBeInTheDocument();
  });
});
