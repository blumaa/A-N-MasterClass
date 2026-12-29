import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { CatalogItem, CatalogSpace } from '../api/catalog';
import { Discover } from './Discover';

const item = (id: string, price: string): CatalogItem => ({
  id,
  kind: 'program',
  title: id,
  subtitle: null,
  coverSrc: null,
  price,
  owned: false,
  buyHref: `/buy/${id}`,
  pageHref: `/page/${id}`,
});

const fiddle: CatalogSpace = {
  slug: 'fiddle',
  name: 'Old-Time Fiddle',
  address: 'https://fiddle.vercel.app',
  text: null,
  siteHref: 'https://fiddle.vercel.app',
  logoSrc: null,
  tabs: [
    { kind: 'program', items: [item('Double Stops', '€49.00')] },
    { kind: 'coaching', items: [item('Private Lessons', '€80.00')] },
  ],
};
const banjo: CatalogSpace = {
  slug: 'banjo',
  name: 'Banjo',
  address: 'https://banjo.vercel.app',
  text: null,
  siteHref: 'https://banjo.vercel.app',
  logoSrc: null,
  tabs: [{ kind: 'coaching', items: [item('Pickers', 'Free')] }],
};

describe('Discover', () => {
  it('lists spaces; the first is open with its tabs', () => {
    render(<Discover spaces={[fiddle, banjo]} />);
    const chooser = screen.getByRole('group', { name: 'Spaces' });
    expect(within(chooser).getByRole('button', { name: /Old-Time Fiddle/ })).toHaveAttribute('aria-pressed', 'true');
    expect(within(chooser).getByRole('button', { name: /Banjo/ })).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByRole('heading', { name: 'Old-Time Fiddle', level: 2 })).toBeInTheDocument();
    expect(screen.getAllByRole('tab').map((t) => t.textContent)).toEqual(['Programs', 'Coaching']);
    expect(screen.getByRole('link', { name: 'Open space page' })).toHaveAttribute('href', 'https://fiddle.vercel.app');
  });

  it('a card opens the item page, same tab; no buying and no "yours" here (G35)', () => {
    render(<Discover spaces={[fiddle]} />);
    const list = screen.getByRole('list', { name: 'Programs' });
    expect(within(list).getByText('€49.00')).toBeInTheDocument();
    const link = within(list).getByRole('link', { name: 'Double Stops' });
    expect(link).toHaveAttribute('href', '/page/Double Stops');
    expect(link).not.toHaveAttribute('target');
    expect(within(list).getAllByRole('link')).toHaveLength(1);
  });

  it('switching tab and space', () => {
    render(<Discover spaces={[fiddle, banjo]} />);
    fireEvent.click(screen.getByRole('tab', { name: 'Coaching' }));
    expect(screen.getByRole('link', { name: 'Private Lessons' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Banjo/ }));
    expect(screen.getByRole('heading', { name: 'Banjo', level: 2 })).toBeInTheDocument();
    expect(screen.getAllByRole('tab').map((t) => t.textContent)).toEqual(['Coaching']);
    expect(screen.getByRole('link', { name: 'Pickers' })).toBeInTheDocument();
  });

  it('space with nothing yet: points to its site', () => {
    render(<Discover spaces={[{ ...banjo, tabs: [] }]} />);
    expect(screen.getByText('Nothing here yet.')).toBeInTheDocument();
    expect(screen.queryByRole('tab')).toBeNull();
  });

  it('no spaces: empty state', () => {
    render(<Discover spaces={[]} />);
    expect(screen.getByText('No spaces yet')).toBeInTheDocument();
  });
});
