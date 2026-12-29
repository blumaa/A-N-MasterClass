import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ProductCardGrid } from '@/components/ProductCard/ProductCard';
import type { Product } from '@/lib/data/types';
import { ProductTiles } from './ProductTiles';

const circle: Product = {
  id: 'c', spaceId: 's', kind: 'community', slug: 'circle', title: 'Circle', subtitle: null,
  status: 'published', position: 0, themeOverride: null, certificates: false, coverPath: null, onFrontPage: true,
};

describe('ProductTiles', () => {
  it('adds linked cards, each named with its kind, to a shared grid', () => {
    render(
      <ProductCardGrid label="Library">
        <ProductTiles kind="Community" products={[circle]} href={(s) => `/community/${s}`} imageSrc={String} />
      </ProductCardGrid>,
    );
    expect(screen.getByRole('list', { name: 'Library' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Circle' })).toHaveAttribute('href', '/community/circle');
    expect(screen.getByText('Community')).toBeInTheDocument();
  });

  it('renders nothing without products', () => {
    render(<ProductTiles kind="Community" products={[]} href={String} imageSrc={String} />);
    expect(screen.queryByRole('listitem')).toBeNull();
  });
});
